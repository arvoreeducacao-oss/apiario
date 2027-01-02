U=$1
s() { xcrun simctl spawn "$U" "$@"; }
kinds="keyboard"
ids=(); for k in $kinds; do ids+=("northwind.lab.$k"); done
s defaults write -g AppleKeyboards -array "pt_BR@sw=QWERTY;hw=Automatic" "${ids[@]}" "emoji@sw=Emoji"
s defaults write -g AppleKeyboardsExpanded -int 1
s defaults write com.apple.keyboard.preferences DidShowContinuousPathIntroduction -bool true
for i in "${ids[@]}"; do s pluginkit -e use -i "$i"; done
xcrun simctl ui "$U" appearance dark
s launchctl stop com.apple.SpringBoard; sleep 15
fresh() { local p; p=$(s launchctl list | grep com.apple.InputUI | awk '{print $1}'); [ -n "$p" ] && [ "$p" != "-" ] && kill -9 "$p"; sleep 2; }
clean() { for k in KeyboardLastUsed KeyboardLastUsedForLanguage KeyboardsCurrentAndNext; do s defaults delete com.apple.keyboard.preferences $k 2>/dev/null; done; fresh; }
clean; bash lab/hand.sh "$U" shots photo 0 t globe q space photos t q space
clean; bash lab/hand.sh "$U" shots away 0 t globe q space home t q space
clean; bash lab/hand.sh "$U" shots searchphoto 0 s globe photos t q space
clean; bash lab/hand.sh "$U" shots cycle 0 t globe q globe globe globe t space
clean; bash lab/hand.sh "$U" shots native 0 note globe q photos note q home note
