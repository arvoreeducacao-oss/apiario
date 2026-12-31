require 'json'

settings = File.join(Pod::Config.instance.installation_root, 'Podfile.properties.json')
twilio = File.exist?(settings) && JSON.parse(File.read(settings))['apiario.twilio'] == 'true'

Pod::Spec.new do |s|
  s.name           = 'HiveReplies'
  s.version        = '1.0.0'
  s.summary        = 'Answers a Hive question from its notice'
  s.description    = 'Holds the key this phone signs with in a Hive and sends the answer picked on a notice'
  s.author         = 'The Apiário authors'
  s.homepage       = 'https://github.com/arvoreeducacao-oss/apiario'
  s.license        = 'Apache-2.0'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.swift_version  = '5.9'
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.dependency 'ExpoNotifications'
  s.dependency 'TwilioVoice', '7.0.0' if twilio

  s.source_files = '**/*.{h,m,swift}'
  s.exclude_files = 'tool-calls/TwilioLine.swift' unless twilio
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule',
    'EXCLUDED_ARCHS[sdk=iphonesimulator*]' => 'x86_64'
  }
  s.user_target_xcconfig = { 'EXCLUDED_ARCHS[sdk=iphonesimulator*]' => 'x86_64' }
end
