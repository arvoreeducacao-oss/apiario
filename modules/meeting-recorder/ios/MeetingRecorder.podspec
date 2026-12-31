Pod::Spec.new do |s|
  s.name           = 'MeetingRecorder'
  s.version        = '1.0.0'
  s.summary        = 'Records a meeting while the phone is locked'
  s.description    = 'Records the microphone to a growing file that can be read while it is written'
  s.author         = 'The Apiário authors'
  s.homepage       = 'https://github.com/arvoreeducacao-oss/apiario'
  s.license        = 'Apache-2.0'
  s.platforms      = { :ios => '16.4' }
  s.source         = { git: '' }
  s.swift_version  = '5.9'
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.{h,m,swift}'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
