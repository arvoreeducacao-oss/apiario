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
bash lab/run.sh "$U" shots first "ours:s blur ours:t"
for k in $kinds; do fresh; bash lab/run.sh "$U" shots "$k" "apple:t blur ours:t text blur ours:s blur ours:note" 0 "northwind.lab.$k"; done
bash lab/run.sh "$U" shots bar "apple:t blur ours:t blur ours:s" 1
s defaults write com.apple.keyboard.preferences KeyboardPrediction -bool false; fresh
bash lab/run.sh "$U" shots quiet "apple:t blur ours:t blur ours:s"
