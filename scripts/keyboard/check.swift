import Foundation

let folder = URL(fileURLWithPath: CommandLine.arguments[1])
let list = URL(fileURLWithPath: CommandLine.arguments[2])
let speller = Speller(
  [Lexicon(try Data(contentsOf: folder.appendingPathComponent("words.txt")))],
  pairs: Pairs(try Data(contentsOf: folder.appendingPathComponent("pairs.txt")))
)

var wrong = 0
var all = 0
for line in try String(contentsOf: list, encoding: .utf8).split(separator: "\n") {
  let parts = line.components(separatedBy: "\t")
  let (typed, expected, before) = (parts[0], parts[1], parts.count > 2 ? parts[2] : ",")
  let written = speller.read(typed, after: before).fix ?? typed
  all += 1
  if written != expected {
    wrong += 1
    print("\(before) \(typed): wrote \(written), expected \(expected)")
  }
}
print("\(all - wrong) of \(all) words")
exit(wrong == 0 ? 0 : 1)
