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
go web "apple:t blur ours:t text blur ours:s blur ours:t"
go websearch "apple:s blur ours:s blur ours:t"
go webalone "ours:t blur ours:s"
go webinput "apple:p blur ours:p"
go photos "apple:t blur ours:t blur photos ours:t"
fresh; bash lab/run.sh "$U" shots webbar "apple:t blur ours:t blur ours:s" 1
