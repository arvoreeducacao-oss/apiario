#import <Foundation/Foundation.h>
#import <dlfcn.h>
#import <objc/message.h>
#import <objc/runtime.h>
int main(int c,char**v){@autoreleasepool{
 dlopen("/Library/Developer/PrivateFrameworks/CoreSimulator.framework/CoreSimulator",RTLD_NOW);
 Class C=NSClassFromString(@"SimServiceContext"); NSError*e=nil;
 id ctx=((id(*)(id,SEL,id,NSError**))objc_msgSend)(C,sel_registerName("sharedServiceContextForDeveloperDir:error:"),@(v[2]),&e);
 id set=((id(*)(id,SEL,NSError**))objc_msgSend)(ctx,sel_registerName("defaultDeviceSetWithError:"),&e);
 NSDictionary*by=((id(*)(id,SEL))objc_msgSend)(set,sel_registerName("devicesByUDID"));
 id d=by[[[NSUUID alloc]initWithUUIDString:@(v[1])]];
 unsigned n=0;Method*m=class_copyMethodList(object_getClass(d),&n);
 for(unsigned i=0;i<n;i++){const char*s=sel_getName(method_getName(m[i])); if(strcasestr(s,"keyboard"))printf("%s\n",s);}
 SEL s=sel_registerName("setHardwareKeyboardEnabled:keyboardType:error:");
 if([d respondsToSelector:s]){BOOL ok=((BOOL(*)(id,SEL,BOOL,unsigned char,NSError**))objc_msgSend)(d,s,NO,0,&e);printf("ok=%d %s\n",ok,e.description.UTF8String?:"");}
}}
