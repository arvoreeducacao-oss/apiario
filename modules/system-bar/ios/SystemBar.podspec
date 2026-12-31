Pod::Spec.new do |s|
  s.name           = 'SystemBar'
  s.version        = '1.0.0'
  s.summary        = 'Draws the bottom bar of a page with the tab bar of the system'
  s.description    = 'Only the tab bar of iOS 26 has the Liquid Glass and the lens that follows the finger, so the app lends it to the page'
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
