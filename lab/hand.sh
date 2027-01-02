U=$1; OUT=$2; NAME=$3; BAR=$4; shift 4
mkdir -p "$OUT"
at() { case $1 in s) echo 123 157;; t) echo 122 216;; p) echo 122 274;; note) echo 170 430;; plain) echo 170 510;; globe) echo 43 915;; photos) echo 380 155;; close) echo 380 215;; q) echo 25 683;; space) echo 223 856;; esac; }
xcrun simctl terminate "$U" northwind.lab 2>/dev/null
SIMCTL_CHILD_FREE=1 SIMCTL_CHILD_BAR="$BAR" xcrun simctl launch --console-pty "$U" northwind.lab > "$OUT/$NAME.log" 2>&1 &
for i in $(seq 1 40); do grep -q READY "$OUT/$NAME.log" && break; sleep 0.25; done
n=0; said=""
read -r x y <<< "$(at "$1")"
for i in $(seq 1 12); do axe tap -x "$x" -y "$y" --udid "$U" >/dev/null 2>&1; sleep 1; grep -q '^FRAME' "$OUT/$NAME.log" && break; done
for step in "$@"; do
  if [ "$step" = home ]; then
    axe button home --udid "$U" >/dev/null 2>&1; sleep 1.5; xcrun simctl launch "$U" northwind.lab >/dev/null 2>&1
  else
    read -r x y <<< "$(at "$step")"; axe tap -x "$x" -y "$y" --udid "$U" >/dev/null 2>&1 || said="$said !"
  fi
  [ "$step" = photos ] && sleep 3.5; sleep 2
  f="$OUT/$NAME-$(printf %02d $n)-$step.png"; n=$((n+1))
  xcrun simctl io "$U" screenshot "$f" >/dev/null 2>&1; sips -Z 1100 "$f" >/dev/null 2>&1
  said="$said $step=$(grep '^FRAME' "$OUT/$NAME.log" | tail -1 | tr -d '\r' | awk '{print ($2>=956?0:$3)}')"
done
xcrun simctl terminate "$U" northwind.lab
echo "== $NAME:$said" | tee -a "$OUT/hand.txt"
