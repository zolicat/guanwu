package studio.guanwu.check;

import android.app.*;
import android.content.*;
import android.os.*;
import android.view.*;
import android.webkit.*;
import java.util.concurrent.*;

public final class DeviceCheck extends Instrumentation {
    String mode;
    WebView web;
    @Override public void onCreate(Bundle args){mode=args.getString("mode","network");start();}
    private WebView find(View view){
        if(view instanceof WebView)return (WebView)view;
        if(view instanceof ViewGroup){
            ViewGroup group=(ViewGroup)view;
            for(int i=0;i<group.getChildCount();i++){
                WebView v=find(group.getChildAt(i));if(v!=null)return v;
            }
        }
        return null;
    }
    private String js(String code)throws Exception{
        BlockingQueue<String> queue=new ArrayBlockingQueue<>(1);
        runOnMainSync(()->web.evaluateJavascript(code,r->queue.offer(r==null?"undefined":r)));
        return queue.poll(10,TimeUnit.SECONDS);
    }
    private void waitUntil(String code,int timeout)throws Exception{
        long start=SystemClock.elapsedRealtime();
        while(!"true".equals(js("Boolean("+code+")"))){
            if(SystemClock.elapsedRealtime()-start>timeout)throw new Exception("timeout "+code+" "+js("document.body.innerText.slice(0,140)")+" "+js("Editions.status()"));
            Thread.sleep(200);
        }
    }
    void log(String msg){
        Bundle out=new Bundle();out.putString("stream","\n"+msg+"\n");sendStatus(0,out);
    }
    void tap(String selector)throws Exception{
        waitUntil("document.querySelector('"+selector+"')",6000);
        js("document.querySelector('"+selector+"').click()");Thread.sleep(160);
    }
    void gallery(boolean offline)throws Exception{
        log("archive "+js("[Object.keys(netQA.edits||{}).length,Object.keys(netQA.issues).sort().slice(-2),Object.values(netQA.edits||{}).slice(-1).map(x=>x.title)]"));
        waitUntil("Object.keys(netQA.edits||{}).length>=2",1000);
        tap("#dock [data-act=\"explore\"]");
        waitUntil("document.querySelector('#newsResults .editionTile')",8000);
        for(String t:new String[]{"room","arch","stage"}){
            tap("[data-news=\"tab:"+t+"\"]");
            tap("#newsResults .editionTile");
            waitUntil("document.querySelector('.galleryPic img')?.naturalWidth>90",45000);
            js("window.startUrl=document.querySelector('.galleryPic img').src");
            log("opened "+t+" "+js("[document.querySelector('.gallery h1').innerText,document.querySelector('.netPages time').innerText,document.querySelector('.galleryPic img').naturalWidth]"));
            tap("[data-news=\"next\"]");
            waitUntil("document.querySelector('.galleryPic img')?.naturalWidth>90 && document.querySelector('.galleryPic img').src!==startUrl",45000);
            log("second "+t+" "+js("[document.querySelector('.netPages time').innerText,document.querySelector('.galleryPic img').naturalWidth,document.documentElement.scrollWidth===innerWidth]"));
            tap("[data-news=\"zoom\"]");
            tap("#modal [data-act=\"magnify\"]");
            waitUntil("document.querySelector('#modal img.enlarged')",2000);
            tap("#modal [data-act=\"close\"]");
            tap(".goStudio [data-act^=\"color:\"]");
            waitUntil("document.querySelectorAll('.spct i').length>1",12000);
            log("palette "+js("document.querySelectorAll('.spct i').length"));
            tap("#bar [data-act=\"back\"]");
            tap("#bar [data-act=\"back\"]");
        }
        if(!offline){
            for(String kind:new String[]{"影视","舞台","展览","装置"}){
                tap("[data-news=\"scene:"+kind+"\"]");
                log(kind+" "+js("document.querySelector('.netCount span')?.innerText"));
                tap("#newsResults .editionTile");
                waitUntil("document.querySelector('.galleryPic img')?.naturalWidth>90",35000);
                log(kind+" "+js("[document.querySelector('.gallery h1').innerText,document.querySelector('.netPages time').innerText,document.querySelector('.galleryPic img').naturalWidth]"));
                tap("#bar [data-act=\"back\"]");
            }
        }
        tap("#dock [data-act=\"today\"]");
        tap(".week");
        waitUntil("document.querySelector('.digest h1')",5000);
        String last=js("document.querySelector('.digest time').innerText");
        log("current "+last+" "+js("document.querySelector('.digest h1').innerText"));
        waitUntil("document.querySelector('.netCover img')?.naturalWidth>60",45000);
        tap(".digest .shelf .week");
        log("archive read "+js("[document.querySelector('.digest time').innerText,document.querySelector('.digest h1').innerText]"));
        if(last.equals(js("document.querySelector('.digest time').innerText")))throw new Exception("same archive");
        waitUntil("document.querySelector('.netCover img')?.naturalWidth>60",45000);
        tap("#bar [data-act=\"back\"]");
        if(!last.equals(js("document.querySelector('.digest time').innerText")))throw new Exception("wrong back");
        if(offline)waitUntil("!navigator.onLine && JSON.parse(Editions.status()).cache>0",2000);
        log("distinct editorial titles "+js("new Set(Object.values(netQA.edits||{}).map(e=>e.title)).size"));
        log("final "+js("Editions.status()"));
    }
    void rollover()throws Exception{
        Class<?> weekly=Class.forName("studio.guanwu.design.Weekly",true,getTargetContext().getClassLoader());
        java.lang.reflect.Method merge=weekly.getDeclaredMethod("merge",org.json.JSONObject.class,org.json.JSONObject.class,long.class,int.class);
        merge.setAccessible(true);
        org.json.JSONObject items=new org.json.JSONObject(),archive=new org.json.JSONObject();
        long sun=java.time.Instant.parse("2026-12-20T10:00:00Z").toEpochMilli();
        for(int n=0;n<11;n++){
            long stamp=sun+n*604800000L;
            for(int i=0;i<3;i++){
                String id="id-"+n+"-"+i;
                items.put(id,new org.json.JSONObject().put("id",id).put("at",stamp).put("title","abc")
                    .put("area","room").put("images",new org.json.JSONArray()));
            }
            merge.invoke(null,items,archive,stamp-1,8);
            merge.invoke(null,items,archive,stamp,1);
            if(archive.length()!=n)throw new Exception("premature archive");
            merge.invoke(null,items,archive,stamp,8);
            merge.invoke(null,items,archive,stamp+3000,8);
            if(archive.length()!=n+1||archive.getJSONArray("2026-12-20").length()!=3)throw new Exception("archive mutated");
        }
        log("Weekly.merge / Beijing 17:59:59.999, 18:00, partial feeds, duplicate refresh, 11 weeks and year boundary passed");
    }
    void check()throws Exception{
        waitUntil("window.GW && window.Editions",15000);
        log("initial "+js("Editions.status()"));
        rollover();
        if(mode.equals("ui")){
            waitUntil("document.querySelector('#page .week')",6000);
            tap("#page .week");
            waitUntil("document.querySelector('.digest')",7000);
            js("window.pre=JSON.parse(Editions.status()).version");
            tap(".digest [data-news=\"reload\"]");
            waitUntil("JSON.parse(Editions.status()).version>pre && JSON.parse(Editions.status()).ok>0",80000);
            tap("#dock [data-act=\"today\"]");
        }
        waitUntil("JSON.parse(Editions.status()).ready && !JSON.parse(Editions.status()).busy",85000);
        log("sync "+js("Editions.status()"));
        js("window.netQA=null;fetch('live/list.json').then(r=>r.json()).then(v=>window.netQA=v)");
        waitUntil("window.netQA && netQA.items.length",7000);
        log("network "+js("[netQA.items.length,Object.keys(netQA.issues),['room','arch','stage'].map(t=>netQA.items.filter(a=>a.area==t&&a.count>1).length),!!JSON.parse(localStorage.guanwu).saved.wave]"));
        if(mode.equals("ui")||mode.equals("offline"))gallery(mode.equals("offline"));
        if(mode.equals("network")){
            js("window.got=[];for(let t of ['room','arch','stage']){let a=netQA.items.find(x=>x.area==t&&x.count>1);for(let n of [0,1]){let im=new Image();im.src='live/full/'+a.id+'/'+n;im.decode().then(()=>got.push([t,n,im.naturalWidth,im.naturalHeight])).catch(()=>got.push([t,n,'failed']))}}");
            waitUntil("got.length===6",65000);
            log("network-images "+js("got"));
            if(js("got").contains("failed"))throw new Exception("decode failed");
        }
    }
    @Override public void onStart(){
        Bundle result=new Bundle();int code=Activity.RESULT_CANCELED;
        try{
            if(mode.equals("ui")){
                java.io.File dir=getTargetContext().getCacheDir();
                java.io.File frames=new java.io.File(dir,"frames");
                if(frames.exists()&&!frames.renameTo(new java.io.File(dir,"frames-previous-"+System.currentTimeMillis())))throw new Exception("cannot isolate cache");
            }
            Activity a=startActivitySync(new Intent().setClassName(getTargetContext(),"studio.guanwu.design.MainActivity").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            runOnMainSync(()->web=find(a.getWindow().getDecorView()));
            check();
            result.putString("stream","\nPASS "+mode+"\n");code=Activity.RESULT_OK;
        }catch(Throwable e){result.putString("stream","\nFAIL "+e.toString()+"\n");}
        finish(code,result);
    }
}
