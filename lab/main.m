#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>
#import <PhotosUI/PhotosUI.h>
#import <objc/runtime.h>
#import <objc/message.h>

static BOOL wantsOurs = NO;
static BOOL plain = YES;
static id Mode(void) {
  for (UITextInputMode *mode in UITextInputMode.activeInputModes) {
    NSString *name = [mode valueForKey:@"identifier"];
    NSString *keys = NSProcessInfo.processInfo.environment[@"KEYS"] ?: @"northwind.lab.keyboard";
    if (wantsOurs ? [name isEqual:keys] : ![name containsString:@"northwind"] && ![name containsString:@"emoji"]) return mode;
  }
  return nil;
}
static id NoBar(id me, SEL at) { return nil; }
static id ModeOf(id me, SEL at) { return Mode(); }

@interface Note : UITextView
@end
@implementation Note
- (UITextInputMode *)textInputMode { return NSProcessInfo.processInfo.environment[@"FREE"] ? [super textInputMode] : Mode(); }
@end

@interface Root : UIViewController <WKNavigationDelegate, PHPickerViewControllerDelegate>
@end
@implementation Root {
  WKWebView *page;
  Note *note;
  Note *plainNote;
  NSArray *steps;
}
- (void)viewDidLoad {
  [super viewDidLoad];
  self.view.backgroundColor = UIColor.blackColor;
  self.overrideUserInterfaceStyle = UIUserInterfaceStyleDark;
  page = [[WKWebView alloc] initWithFrame:self.view.bounds];
  page.navigationDelegate = self;
  SEL set = sel_getUid("_setInputDelegate:");
  if ([page respondsToSelector:set]) ((void (*)(id, SEL, id))objc_msgSend)(page, set, self);
  page.scrollView.contentInsetAdjustmentBehavior = UIScrollViewContentInsetAdjustmentNever;
  [self.view addSubview:page];
  note = [[Note alloc] initWithFrame:CGRectMake(20, 400, 300, 60)];
  [self.view addSubview:note];
  note.accessibilityLabel = @"note";
  plainNote = [[Note alloc] initWithFrame:CGRectMake(20, 480, 300, 60)];
  plainNote.autocorrectionType = UITextAutocorrectionTypeNo;
  plainNote.spellCheckingType = UITextSpellCheckingTypeNo;
  plainNote.backgroundColor = UIColor.darkGrayColor;
  [self.view addSubview:plainNote];
  UIButton *photos = [UIButton buttonWithType:UIButtonTypeSystem];
  photos.frame = CGRectMake(330, 130, 100, 50);
  [photos setTitle:@"photos" forState:UIControlStateNormal];
  [photos addTarget:self action:@selector(openPhotos) forControlEvents:UIControlEventTouchUpInside];
  [self.view addSubview:photos];
  UIButton *close = [UIButton buttonWithType:UIButtonTypeSystem];
  close.frame = CGRectMake(330, 190, 100, 50);
  [close setTitle:@"close" forState:UIControlStateNormal];
  [close addTarget:self action:@selector(closeKeys) forControlEvents:UIControlEventTouchUpInside];
  [self.view addSubview:close];
  [NSNotificationCenter.defaultCenter addObserverForName:UIKeyboardDidChangeFrameNotification object:nil queue:nil usingBlock:^(NSNotification *n) {
    CGRect f = [n.userInfo[UIKeyboardFrameEndUserInfoKey] CGRectValue];
    printf("FRAME %.1f %.1f\n", f.origin.y, f.size.height); fflush(stdout);
  }];
  [page loadHTMLString:@"<meta name=viewport content='width=device-width'><body style='background:#111;color:#eee;padding-top:90px;font:16px sans-serif'><input id=s type=search autocomplete=off autocorrect=off spellcheck=false placeholder=Search><br><br><textarea id=t rows=1 autocomplete=off placeholder=talk></textarea><br><br><input id=p type=text>" baseURL:[NSURL URLWithString:@"https://northwind.example/"]];
}
- (NSInteger)_webView:(WKWebView *)webView decidePolicyForFocusedElement:(id)element { printf("FOCUS\n"); return 1; }
- (UIView *)content {
  for (UIView *v in page.scrollView.subviews) if ([NSStringFromClass(v.class) hasPrefix:@"WK"]) return v;
  return nil;
}
- (void)webView:(WKWebView *)webView didFinishNavigation:(WKNavigation *)navigation {
  UIView *content = [self content];
  Class base = content.class;
  SEL focus = sel_getUid("_elementDidFocus:userIsInteracting:blurPreviousNode:activityStateChanges:userObject:");
  Method method = class_getInstanceMethod(base, focus);
  printf("SWIZZLE %d\n", method != NULL);
  if (method) {
  IMP original = method_getImplementation(method);
  method_setImplementation(method, imp_implementationWithBlock(^void(id me, void *a, BOOL b, BOOL c, BOOL d, id e) {
    ((void (*)(id, SEL, void *, BOOL, BOOL, BOOL, id))original)(me, focus, a, YES, c, d, e);
  }));
  }
  Class quiet = objc_allocateClassPair(base, "LabContent_SwizzleHelperWK", 0);
  if (plain) class_addMethod(quiet, @selector(inputAccessoryView), (IMP)NoBar, "@@:");
  if (!NSProcessInfo.processInfo.environment[@"FREE"]) class_addMethod(quiet, @selector(textInputMode), (IMP)ModeOf, "@@:");
  objc_registerClassPair(quiet);
  object_setClass(content, quiet);
  for (UITextInputMode *mode in UITextInputMode.activeInputModes) printf("MODE %s\n", [[mode valueForKey:@"identifier"] UTF8String]);
  if (NSProcessInfo.processInfo.environment[@"FREE"]) { printf("READY\n"); fflush(stdout); return; }
  steps = [NSProcessInfo.processInfo.environment[@"STEPS"] componentsSeparatedByString:@" "];
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW, NSEC_PER_SEC), dispatch_get_main_queue(), ^{ [self run:0]; });
}
- (void)closeKeys { [self.view endEditing:YES]; }
- (void)openPhotos {
  PHPickerViewController *picker = [[PHPickerViewController alloc] initWithConfiguration:[PHPickerConfiguration new]];
  picker.delegate = self;
  [self presentViewController:picker animated:YES completion:nil];
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 2 * NSEC_PER_SEC), dispatch_get_main_queue(), ^{ [self dismissViewControllerAnimated:YES completion:nil]; });
}
- (void)run:(NSUInteger)at {
  if (at >= steps.count) { printf("END\n"); fflush(stdout); return; }
  NSArray *parts = [steps[at] componentsSeparatedByString:@":"];
  NSString *what = parts[0], *arg = parts.count > 1 ? parts[1] : @"";
  double wait = 1.2;
  if ([what isEqual:@"apple"] || [what isEqual:@"ours"]) {
    wantsOurs = [what isEqual:@"ours"];
    if ([arg isEqual:@"note"] || [arg isEqual:@"plain"]) { Note *field = [arg isEqual:@"note"] ? note : plainNote; if (field.isFirstResponder) [field reloadInputViews]; else [field becomeFirstResponder]; }
    else { [[self content] becomeFirstResponder]; [page evaluateJavaScript:[NSString stringWithFormat:@"document.getElementById('%@').focus()", arg] completionHandler:nil]; }
    wait = 3.2;
  } else if ([what isEqual:@"blur"]) {
    [page evaluateJavaScript:@"document.activeElement.blur()" completionHandler:nil];
    [self.view endEditing:YES];
  } else if ([what isEqual:@"text"]) {
    [page evaluateJavaScript:[NSString stringWithFormat:@"document.execCommand('insertText',false,'%@')", [arg isEqual:@"en"] ? @"I think this is a good ide" : @"O teclado novo "] completionHandler:nil];
  } else if ([what isEqual:@"photos"]) {
    PHPickerViewController *picker = [[PHPickerViewController alloc] initWithConfiguration:[PHPickerConfiguration new]];
    picker.delegate = self;
    [self presentViewController:picker animated:YES completion:nil];
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 2 * NSEC_PER_SEC), dispatch_get_main_queue(), ^{ [self dismissViewControllerAnimated:YES completion:nil]; });
    wait = 3.5;
  }
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(wait * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
    printf("SHOT %02lu-%s\n", (unsigned long)at, [steps[at] stringByReplacingOccurrencesOfString:@":" withString:@"-"].UTF8String);
    if (NSProcessInfo.processInfo.environment[@"TREE"]) [self tell];
    [page evaluateJavaScript:@"[innerHeight, visualViewport.height, visualViewport.offsetTop, visualViewport.pageTop, scrollY].join(' ')" completionHandler:^(id value, NSError *error) { printf("PAGE %s\n", [value description].UTF8String); fflush(stdout); }];
    fflush(stdout);
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, NSEC_PER_SEC), dispatch_get_main_queue(), ^{ [self run:at + 1]; });
  });
}
- (void)picker:(PHPickerViewController *)picker didFinishPicking:(NSArray<PHPickerResult *> *)results {}
- (void)tell {
  NSArray *windows = [UIWindow performSelector:sel_getUid("allWindowsIncludingInternalWindows:onlyVisibleWindows:") withObject:@YES withObject:@NO];
  for (UIWindow *window in windows) {
    if (window == self.view.window) continue;
    [self walk:window depth:0];
  }
}
- (void)walk:(UIView *)view depth:(int)depth {
  if (depth > 9) return;
  CGRect f = [view convertRect:view.bounds toView:nil];
  printf("  %*s%s y=%.1f h=%.1f hid=%d a=%.1f\n", depth, "", NSStringFromClass(view.class).UTF8String, f.origin.y, f.size.height, view.hidden, view.alpha);
  for (UIView *child in view.subviews) [self walk:child depth:depth + 1];
}
@end

@interface App : UIResponder <UIApplicationDelegate>
@property(nonatomic, strong) UIWindow *window;
@end
@implementation App
- (BOOL)application:(UIApplication *)app didFinishLaunchingWithOptions:(NSDictionary *)options {
  plain = ![NSProcessInfo.processInfo.environment[@"BAR"] isEqual:@"1"];
  return YES;
}
- (UISceneConfiguration *)application:(UIApplication *)app configurationForConnectingSceneSession:(UISceneSession *)session options:(UISceneConnectionOptions *)options {
  UISceneConfiguration *c = [[UISceneConfiguration alloc] initWithName:nil sessionRole:session.role];
  c.delegateClass = NSClassFromString(@"Scene");
  return c;
}
@end
@interface Scene : UIResponder <UIWindowSceneDelegate>
@property(nonatomic, strong) UIWindow *window;
@end
@implementation Scene
- (void)scene:(UIScene *)scene willConnectToSession:(UISceneSession *)session options:(UISceneConnectionOptions *)options {
  self.window = [[UIWindow alloc] initWithWindowScene:(UIWindowScene *)scene];
  self.window.rootViewController = [Root new];
  [self.window makeKeyAndVisible];
}
@end
int main(int argc, char **argv) {
  @autoreleasepool { return UIApplicationMain(argc, argv, nil, @"App"); }
}
