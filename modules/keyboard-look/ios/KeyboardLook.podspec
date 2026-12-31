Pod::Spec.new do |s|
  s.name           = 'KeyboardLook'
  s.version        = '1.0.0'
  s.summary        = 'Gives the keyboard the look of the page it types on'
  s.description    = 'The app is dark and a page can be light, so the keyboard follows the page and not the app'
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
