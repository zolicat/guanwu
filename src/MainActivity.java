package studio.guanwu.design;

import android.app.*;
import android.content.*;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import java.io.*;
import java.util.*;

public final class MainActivity extends Activity {
    private static final String ORIGIN="https://appassets.androidplatform.net/";
    private WebView browser;
    private Critic critic;
    private Online online;
    private ValueCallback<Uri[]> chooser;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        browser=new WebView(this);
        android.widget.FrameLayout frame=new android.widget.FrameLayout(this);
        frame.addView(browser);
        if (Build.VERSION.SDK_INT>=30) {
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v, i) -> {
                android.graphics.Insets pad=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(pad.left,pad.top,pad.right,pad.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(frame);
        browser.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s=browser.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportMultipleWindows(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setGeolocationEnabled(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        if(Build.VERSION.SDK_INT>=33) s.setAlgorithmicDarkeningAllowed(false);
        browser.setVerticalScrollBarEnabled(false);
        online=Online.get(this);
        UpdateJob.schedule(this);
        browser.addJavascriptInterface(new Object(){
            @JavascriptInterface public void sync(){online.start(true,null);}
            @JavascriptInterface public String status(){return online.status();}
            @JavascriptInterface public void alerts(boolean on){
                runOnUiThread(()->{
                    if(on && Build.VERSION.SDK_INT>=33 && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=0){
                        requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},31);
                    }else setAlerts(on);
                });
            }
        },"Editions");
        critic=new Critic(this,browser);
        browser.addJavascriptInterface(critic,"GuanwuAI");
        browser.addJavascriptInterface(new Object(){
            @JavascriptInterface public void theme(boolean on){runOnUiThread(()->paint(on));}
            @JavascriptInterface public void closeApp(){runOnUiThread(()->finish());}
        },"Device");
        browser.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request){
                String url=request.getUrl().toString();
                if(url.startsWith(ORIGIN)){
                    String name=request.getUrl().getPath();
                    if(name!=null && name.startsWith("/live/"))return online.serve(name);
                    if(name!=null && name.matches("/[a-zA-Z0-9._/-]+") && !name.contains("..")){
                        try{
                            String ext=name.substring(name.lastIndexOf('.')+1).toLowerCase(Locale.ROOT);
                            String mime=MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                            switch(ext){
                                case "woff2": mime="font/woff2";break;
                                case "js": mime="text/javascript";break;
                                case "svg": mime="image/svg+xml";break;
                                case "webp": mime="image/webp";break;
                                case "html": mime="text/html";break;
                                case "css": mime="text/css";break;
                            }
                            InputStream input=getAssets().open(name.substring(1));
                            return new WebResourceResponse(mime==null?"application/octet-stream":mime,
                                    mime!=null && mime.startsWith("text/")?"UTF-8":null,input);
                        }catch(IOException ignored){}
                    }
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Not Found", Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){
                Uri uri=req.getUrl();
                if(req.isForMainFrame() && req.hasGesture() && "https".equals(uri.getScheme()) && uri.getHost()!=null
                   && !uri.toString().startsWith(ORIGIN) && uri.getUserInfo()==null){
                    try{startActivity(new Intent(Intent.ACTION_VIEW,uri).addCategory(Intent.CATEGORY_BROWSABLE));}
                    catch(ActivityNotFoundException ignored){android.widget.Toast.makeText(MainActivity.this,"未找到外部浏览器",0).show();}
                }
                return true;
            }
        });
        browser.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> response,FileChooserParams params){
                if(chooser!=null) chooser.onReceiveValue(null);
                chooser=response;
                try{ startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                        .setType("image/*").putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"image/jpeg","image/png","image/webp","image/heic","image/avif"}),17); }
                catch(ActivityNotFoundException ex){ chooser=null; response.onReceiveValue(null); }
                return true;
            }
        });
        paint(false);
        browser.loadUrl(ORIGIN+"index.html"+("studio.guanwu.WEEK".equals(getIntent().getAction())?"#weekly":""));
    }
    private void setAlerts(boolean on){
        online.prefs.edit().putBoolean("alerts",on).apply();
        android.widget.Toast.makeText(this,on?"周刊提醒已开启":"周刊提醒已关闭",android.widget.Toast.LENGTH_SHORT).show();
        browser.evaluateJavascript("window.noticeChanged && noticeChanged()",null);
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] results){
        super.onRequestPermissionsResult(code,permissions,results);
        if(code==31)setAlerts(results.length>0 && results[0]==0);
    }
    private void paint(boolean on){
        int color=Color.parseColor(on?"#1F211F":"#F6F3EC");
        browser.setBackgroundColor(color);
        getWindow().getDecorView().setBackgroundColor(color);
        if(Build.VERSION.SDK_INT>=30){
            WindowInsetsController controller=getWindow().getInsetsController();
            int flags=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            if(controller!=null)controller.setSystemBarsAppearance(on?0:flags,flags);
        }else{
            getWindow().setStatusBarColor(color);getWindow().setNavigationBarColor(color);
            getWindow().getDecorView().setSystemUiVisibility(on?0:View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
    }
    @Override protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        if(code==17 && chooser!=null){
            Uri u=result==RESULT_OK && data!=null? data.getData():null;
            chooser.onReceiveValue(u!=null && "content".equals(u.getScheme())?new Uri[]{u}:null);
            chooser=null;
        }
    }
    @Override public void onBackPressed(){
        browser.evaluateJavascript("window.gwBack ? gwBack() : false",v->{if(!"true".equals(v))finish();});
    }
    @Override protected void onNewIntent(Intent intent){
        super.onNewIntent(intent);setIntent(intent);
        if(browser!=null&&"studio.guanwu.WEEK".equals(intent.getAction()))
            browser.evaluateJavascript("window.GW && GW.go('week')",null);
    }
    @Override protected void onResume(){
        super.onResume();
        if(online!=null)online.start(false,null);
        if(browser!=null){browser.onResume();browser.evaluateJavascript("window.refreshDate && refreshDate();window.noticeChanged && noticeChanged()",null); }
    }
    @Override protected void onPause(){ if(browser!=null)browser.onPause(); super.onPause(); }
    @Override protected void onDestroy(){
        if(chooser!=null)chooser.onReceiveValue(null);
        if(critic!=null)critic.close();
        if(browser!=null)browser.destroy();
        super.onDestroy();
    }
}
