U=$1
s() { xcrun simctl spawn "$U" "$@"; }
kinds="keyboard many closed symbols mute fixed"
ids=(); for k in $kinds; do ids+=("northwind.lab.$k"); done
s defaults write -g AppleKeyboards -array "pt_BR@sw=QWERTY;hw=Automatic" "${ids[@]}" "emoji@sw=Emoji"
s defaults write -g AppleKeyboardsExpanded -int 1
s defaults write com.apple.keyboard.preferences DidShowContinuousPathIntroduction -bool true
for i in "${ids[@]}"; do s pluginkit -e use -i "$i"; done
xcrun simctl ui "$U" appearance dark
s launchctl stop com.apple.SpringBoard; sleep 15
fresh() { local p; p=$(s launchctl list | grep com.apple.InputUI | awk '{print $1}'); [ -n "$p" ] && [ "$p" != "-" ] && kill -9 "$p"; sleep 2; }
go() { fresh; bash lab/run.sh "$U" shots "$1" "$2" 0 "northwind.lab.${3:-keyboard}"; }
go alone "ours:note blur ours:plain blur ours:note"
go after "apple:note blur ours:note blur ours:plain blur ours:note"
go afterplain "apple:plain blur ours:plain blur ours:note"
go swap "apple:note ours:note blur ours:note"
go back "ours:note blur apple:note blur ours:note blur ours:plain"
for k in many closed symbols mute fixed; do go "$k" "apple:note blur ours:note blur ours:plain" "$k"; done
s defaults write com.apple.keyboard.preferences KeyboardPrediction -bool false
go quiet "apple:note blur ours:note blur ours:plain"
