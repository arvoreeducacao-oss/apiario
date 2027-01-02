U=$1; OUT=$2; NAME=$3; STEPS=$4; BAR=${5:-0}
mkdir -p "$OUT"
xcrun simctl terminate "$U" northwind.lab 2>/dev/null
SIMCTL_CHILD_STEPS="$STEPS" SIMCTL_CHILD_BAR="$BAR" xcrun simctl launch --console-pty "$U" northwind.lab > "$OUT/$NAME.log" 2>&1 &
P=$!
seen=0
for i in $(seq 1 400); do
  n=$(grep -c "^SHOT" "$OUT/$NAME.log" || true)
  if [ "$n" -gt "$seen" ]; then
    seen=$n; s=$(grep "^SHOT" "$OUT/$NAME.log" | tail -1 | tr -d '\r' | cut -d' ' -f2)
    xcrun simctl io "$U" screenshot "$OUT/$NAME-$s.png" >/dev/null 2>&1
    sips -Z 1100 "$OUT/$NAME-$s.png" >/dev/null 2>&1
  fi
  grep -q "^END" "$OUT/$NAME.log" && break
  sleep 0.25
done
xcrun simctl terminate "$U" northwind.lab; kill $P 2>/dev/null; true
