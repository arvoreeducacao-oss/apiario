set -euo pipefail
OUT=$1; APP=$OUT/Lab.app; EXT=$APP/PlugIns/Keys.appex
mkdir -p "$EXT"
SDK=$(xcrun --sdk iphonesimulator --show-sdk-path)
plist() { /usr/libexec/PlistBuddy "$@" >/dev/null; }
cp targets/keyboard/Info.plist "$EXT/Info.plist"
sed -i '' 's/$(PRODUCT_MODULE_NAME)/ApiarioKeyboard/' "$EXT/Info.plist"
for e in "CFBundleIdentifier string northwind.lab.keyboard" "CFBundleExecutable string ApiarioKeyboard" "CFBundlePackageType string XPC!" "CFBundleName string Keys" "CFBundleDisplayName string Keys" "CFBundleVersion string 1" "CFBundleShortVersionString string 1" "MinimumOSVersion string 16.4"; do plist -c "Add :$e" "$EXT/Info.plist"; done
cat > "$APP/Info.plist" <<P
<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>CFBundleIdentifier</key><string>northwind.lab</string><key>CFBundleExecutable</key><string>Lab</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleName</key><string>Lab</string><key>CFBundleVersion</key><string>1</string><key>CFBundleShortVersionString</key><string>1</string><key>MinimumOSVersion</key><string>16.4</string><key>UILaunchScreen</key><dict/><key>UIApplicationSceneManifest</key><dict><key>UIApplicationSupportsMultipleScenes</key><false/></dict></dict></plist>
P
cp targets/keyboard/assets/*.txt "$EXT/"
xcrun --sdk iphonesimulator swiftc -O -wmo -target arm64-apple-ios16.4-simulator -application-extension -parse-as-library -module-name ApiarioKeyboard -emit-executable -Xlinker -e -Xlinker _NSExtensionMain -lobjc $(find targets/keyboard/ -name '*.swift') -o "$EXT/ApiarioKeyboard" &
xcrun --sdk iphonesimulator clang -fobjc-arc -fmodules -Wno-everything -target arm64-apple-ios16.4-simulator -isysroot "$SDK" -framework UIKit -framework WebKit -framework PhotosUI lab/main.m -o "$APP/Lab" &
wait %1; wait %2
variant() {
  local copy="$APP/PlugIns/$1.appex"; cp -R "$EXT" "$copy"
  plist -c "Set :CFBundleIdentifier northwind.lab.$1" "$copy/Info.plist"; plist -c "Set :CFBundleDisplayName $1" "$copy/Info.plist"; shift
  for e in "$@"; do plist -c "$e" "$copy/Info.plist"; done
}
A=":NSExtension:NSExtensionAttributes"
variant many "Set $A:PrimaryLanguage mul"
variant closed "Set $A:RequestsOpenAccess false"
variant symbols "Set $A:IsASCIICapable false"
variant mute "Add :LabMute bool true"
variant fixed "Add :LabFixed bool true"
for e in "$APP"/PlugIns/*.appex; do codesign -s - -f "$e"; done; codesign -s - -f "$APP"
