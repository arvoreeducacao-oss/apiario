import Combine
import UIKit

struct Suggestion: Equatable {
  let text: String
  var isTyped = false
}

final class Typist: ObservableObject {
  enum Shift {
    case off
    case on
    case locked
  }

  private static let doubleTap = 0.35
  private static let fullStop = 0.7
  private static let closers = ".,?!:;)…"

  @Published private(set) var shift = Shift.off
  @Published private(set) var plane = KeyPlane.letters
  @Published private(set) var enter = EnterKey.line
  @Published private(set) var dark = false
  @Published private(set) var isPickingEmoji = false
  @Published private(set) var takesEmojis = true
  @Published private(set) var query: String?
  @Published private(set) var written = ""
  @Published private(set) var suggestions: [Suggestion] = []

  let words = Words()
  let emojis = EmojiMemory()
  private let proxy: () -> UITextDocumentProxy
  private var shiftAt = Date.distantPast
  private var spaceAt = Date.distantPast
  private var fixed: (typed: String, whole: String)?
  private var kept: Set<String> = []
  private var spacedByItself = false

  init(proxy: @escaping () -> UITextDocumentProxy) {
    self.proxy = proxy
  }

  func refresh(style: UIUserInterfaceStyle) {
    let document = proxy()
    let isDark = document.keyboardAppearance == .dark || style == .dark
    if dark != isDark { dark = isDark }
    let next = EnterKey(document.returnKeyType ?? .default)
    if enter != next { enter = next }
    let takes = document.keyboardType != .asciiCapable
    if takesEmojis != takes { takesEmojis = takes }
    settle()
  }

  var found: [Emoji] {
    let recent = emojis.recent
    guard let query, !query.isEmpty else {
      return recent.map { Emoji(Substring($0)) }
    }
    return EmojiFinder.find(query) { recent.firstIndex(of: emojis.shown($0)) }
  }

  func search() {
    guard query == nil else {
      return
    }
    plane = .letters
    shift = .off
    query = ""
  }

  func clearSearch() {
    query = query?.isEmpty == false ? "" : nil
    settle()
  }

  func leaveSearch() {
    guard query != nil else {
      return
    }
    query = nil
    plane = .letters
    settle()
  }

  func press(_ key: Key) {
    if let query {
      look(for: query, adding: key)
      return
    }
    forget()
    let document = proxy()
    let undoable = fixed
    let wasSpaced = spacedByItself
    if key.writes {
      fixed = nil
      spacedByItself = false
    }
    switch key {
    case .letter(let letter):
      type(letter, in: document, afterOwnSpace: wasSpaced)
    case .shift:
      turnShift()
    case .delete:
      delete(in: document, undoing: undoable)
    case .space:
      space(in: document)
    case .enter:
      document.insertText("\n")
      plane = .letters
    case .emoji:
      isPickingEmoji = true
    case .plane(let next):
      isPickingEmoji = false
      plane = next
    }
    if key != .shift { settle() }
  }

  func accept(_ suggestion: Suggestion) {
    let document = proxy()
    let word = currentWord(in: document)
    if suggestion.isTyped {
      kept.insert(word.lowercased())
    } else {
      word.forEach { _ in document.deleteBackward() }
      document.insertText(suggestion.text)
    }
    document.insertText(" ")
    fixed = nil
    spacedByItself = true
    plane = .letters
    settle()
  }

  func moveCursor(_ steps: Int) {
    guard query == nil else {
      return
    }
    forget()
    proxy().adjustTextPosition(byCharacterOffset: steps)
  }

  func write(_ text: String) {
    let document = proxy()
    let before = document.documentContextBeforeInput ?? ""
    let apart = before.last.map { !$0.isWhitespace && !"([{\"“'".contains($0) } ?? false
    let whole = (apart ? " " : "") + text
    document.insertText(whole)
    written = whole
    settle()
  }

  func write(emoji: String) {
    forget()
    fixed = nil
    spacedByItself = false
    proxy().insertText(emoji)
    settle()
  }

  func undo() {
    let document = proxy()
    written.forEach { _ in document.deleteBackward() }
    forget()
    settle()
  }

  func forget() {
    if !written.isEmpty { written = "" }
  }

  private func look(for text: String, adding key: Key) {
    switch key {
    case .letter(let letter):
      query = text + (shift == .off ? letter : letter.uppercased())
      if shift == .on { shift = .off }
    case .space:
      query = text + " "
      plane = .letters
    case .delete: query = String(text.dropLast())
    case .shift: turnShift()
    case .plane(let next): plane = next
    case .enter, .emoji: leaveSearch()
    }
  }

  private func type(_ letter: String, in document: UITextDocumentProxy, afterOwnSpace: Bool) {
    if Self.closers.contains(letter) {
      if afterOwnSpace { document.deleteBackward() } else { correct(in: document, adding: letter) }
    }
    document.insertText(shift == .off ? letter : letter.uppercased())
    if shift == .on { shift = .off }
    if letter == "'" { plane = .letters }
  }

  private func delete(in document: UITextDocumentProxy, undoing correction: (typed: String, whole: String)?) {
    guard let correction, document.documentContextBeforeInput?.hasSuffix(correction.whole) == true else {
      document.deleteBackward()
      return
    }
    correction.whole.forEach { _ in document.deleteBackward() }
    document.insertText(correction.typed)
    kept.insert(correction.typed.lowercased())
  }

  private func space(in document: UITextDocumentProxy) {
    let now = Date()
    let before = document.documentContextBeforeInput ?? ""
    let ends = before.hasSuffix(" ") && (before.dropLast().last.map { $0.isLetter || $0.isNumber } ?? false)
    if ends, now.timeIntervalSince(spaceAt) < Self.fullStop {
      document.deleteBackward()
      document.insertText(". ")
      spaceAt = .distantPast
    } else {
      correct(in: document, adding: " ")
      document.insertText(" ")
      spaceAt = now
    }
    plane = .letters
  }

  private func correct(in document: UITextDocumentProxy, adding end: String) {
    let word = currentWord(in: document)
    guard helps(document), !word.isEmpty, !kept.contains(word.lowercased()), let whole = words.fix(word) else {
      return
    }
    word.forEach { _ in document.deleteBackward() }
    document.insertText(whole)
    fixed = (typed: word, whole: whole + end)
  }

  private func settle() {
    guard query == nil else {
      return
    }
    capitalize()
    suggest()
  }

  private func suggest() {
    let document = proxy()
    let next = helps(document) ? options(for: currentWord(in: document)) : []
    if next != suggestions { suggestions = next }
  }

  private func options(for word: String) -> [Suggestion] {
    guard !word.isEmpty else {
      return (shift == .off ? Words.followers : Words.openers).map { Suggestion(text: $0) }
    }
    let fix = kept.contains(word.lowercased()) ? nil : words.fix(word)
    let others = words.near(word, limit: 3).filter { $0 != fix }
    return [Suggestion(text: word, isTyped: true)]
      + ((fix.map { [$0] } ?? []) + others).prefix(2).map { Suggestion(text: $0) }
  }

  private func helps(_ document: UITextDocumentProxy) -> Bool {
    guard document.autocorrectionType != .no else {
      return false
    }
    return switch document.keyboardType ?? .default {
    case .emailAddress, .URL, .asciiCapableNumberPad, .numberPad, .phonePad, .decimalPad: false
    default: true
    }
  }

  private func currentWord(in document: UITextDocumentProxy) -> String {
    let before = document.documentContextBeforeInput ?? ""
    return String(before.reversed().prefix { $0.isLetter || $0 == "-" }.reversed())
  }

  private func turnShift() {
    let now = Date()
    switch shift {
    case .off: shift = .on
    case .on: shift = now.timeIntervalSince(shiftAt) < Self.doubleTap ? .locked : .off
    case .locked: shift = .off
    }
    shiftAt = now
  }

  private func capitalize() {
    guard shift != .locked else {
      return
    }
    let document = proxy()
    let before = document.documentContextBeforeInput ?? ""
    let starts = switch document.autocapitalizationType ?? .sentences {
    case .none: false
    case .allCharacters: true
    case .words: before.last?.isWhitespace ?? true
    default: Self.startsSentence(after: before)
    }
    let next: Shift = starts ? .on : .off
    if shift != next { shift = next }
  }

  private static func startsSentence(after before: String) -> Bool {
    guard let last = before.last else {
      return true
    }
    guard last.isWhitespace else {
      return false
    }
    if last.isNewline { return true }
    let word = before.reversed().first { !$0.isWhitespace }
    return word.map { ".!?…".contains($0) } ?? true
  }
}
