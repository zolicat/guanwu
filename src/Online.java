package studio.guanwu.design;

import android.content.*;
import android.graphics.*;
import android.text.Html;
import android.util.AtomicFile;
import android.util.Xml;
import android.webkit.WebResourceResponse;
import org.json.*;
import org.xmlpull.v1.XmlPullParser;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.*;

/** Fixed subscriptions only. No raw third party markup, arbitrary URLs or cookies reach WebView. */
final class Online {
    static final String[] FEEDS={
        "https://design-milk.com/category/interior-design/feed/",
        "https://design-milk.com/category/architecture/feed/",
        "https://www.dezeen.com/interiors/feed/",
        "https://www.dezeen.com/tag/set-design/feed/",
        "https://www.dezeen.com/tag/exhibition-design/feed/",
        "https://www.dezeen.com/architecture/feed/",
        "https://design-milk.com/tag/installation/feed/",
        "https://dashboard.gooood.cn/feed"
    };
    static final String[] ZONES={"room","arch","room","stage","stage","arch","stage","more"};
    private static final Pattern PHOTO=Pattern.compile("(?i)<img\\b[^>]{0,5000}?\\ssrc\\s*=\\s*['\"](https://[^'\"\\s<>]{1,1200})['\"]");
    private static final Pattern ROUTE=Pattern.compile("/live/(small|full)/(net-[a-f0-9]{24})/([0-9]{1,3})");
    private static final int M=1024*1024;
    private final ExecutorService readers=Executors.newFixedThreadPool(3);
    private final Semaphore slots=new Semaphore(3,true);
    private final Object[] guards=new Object[37];
    private final AtomicInteger fetched=new AtomicInteger(),hits=new AtomicInteger(),failed=new AtomicInteger();
    private final Context ctx;
    final SharedPreferences prefs;
    private final File pictures;
    private final AtomicFile store;
    private volatile boolean loading,ready;
    private volatile long revision,lastTry;
    private volatile String report="";
    private volatile int successes;
    private final List<Runnable> after=new ArrayList<>();
    private volatile JSONObject catalog=new JSONObject();
    private volatile byte[] body="{\"items\":[],\"issues\":{}}".getBytes(StandardCharsets.UTF_8);
    private static Online instance;
    static synchronized Online get(Context c){
        if(instance==null)instance=new Online(c.getApplicationContext());
        return instance;
    }
    private Online(Context context){
        ctx=context;
        prefs=ctx.getSharedPreferences("editions",0);
        pictures=new File(ctx.getCacheDir(),"frames");
        pictures.mkdirs();
        store=new AtomicFile(new File(ctx.getFilesDir(),"library-v2.json"));
        for(int i=0;i<guards.length;i++)guards[i]=new Object();
    }
    String status(){
        return "{\"ready\":"+ready+",\"busy\":"+loading+",\"version\":"+revision+
            ",\"ok\":"+successes+",\"alerts\":"+prefs.getBoolean("alerts",false)+",\"at\":"+prefs.getLong("at",0)+
            ",\"received\":"+fetched.get()+",\"cache\":"+hits.get()+",\"failed\":"+failed.get()+",\"report\":"+JSONObject.quote(report)+"}";
    }
    synchronized void start(boolean force,Runnable done){
        if(done!=null)after.add(done);
        if(loading)return;
        loading=true;
        new Thread(()->{
            try{
                if(!ready){
                    if(store.getBaseFile().exists()){
                        try{publish(new JSONObject(new String(store.readFully(),StandardCharsets.UTF_8)));}
                        catch(Exception ex){report="本机目录未能读取";}
                    }
                    ready=true;
                }
                long now=System.currentTimeMillis();
                long last=prefs.getLong("at",0);
                long wait=force?15000:90000;
                boolean nextIssue=!Weekly.cutoff(last).equals(Weekly.cutoff(now));
                boolean missing=now-last>=30*60000L && (prefs.getBoolean("partial",false) ||
                    catalog.optJSONObject("edits")==null || !catalog.optJSONObject("edits").has(Weekly.cutoff(now)));
                boolean due=last==0||now-last>=6*3600000L||last>now||nextIssue||missing;
                if((now-lastTry>=wait||now<lastTry||(!force&&lastTry<now&&!Weekly.cutoff(lastTry).equals(Weekly.cutoff(now)))) && (force||due||!catalog.has("edits"))){
                    lastTry=now;
                    sync();
                }
            }catch(Exception e){report="更新未完成 · "+e.getClass().getSimpleName();successes=0;}
            finally{
                synchronized(this){
                    loading=false;
                    for(Runnable r:after)r.run();
                    after.clear();
                }
            }
        },"GuanwuUpdates").start();
    }
    static String key(String url)throws Exception{
        byte[] h=MessageDigest.getInstance("SHA-256").digest(url.getBytes(StandardCharsets.UTF_8));
        StringBuilder s=new StringBuilder();
        for(int i=0;i<12;i++)s.append(Integer.toHexString((h[i]&255)+256).substring(1));
        return s.toString();
    }
    private static String plain(String raw,int n){
        String t=raw.substring(0,Math.min(8000,raw.length())).replaceAll("<[^>]*>"," ");
        t=Html.fromHtml(t,Html.FROM_HTML_MODE_COMPACT).toString().replaceAll("[\\u0000-\\u001f\\s\\u00a0]+"," ").trim();
        return t.length()>n?t.substring(0,n)+"…":t;
    }
    static boolean allowed(String raw,boolean pic){
        try{
            URI u=URI.create(raw);
            String host=u.getHost();
            if(host==null||!"https".equals(u.getScheme())||u.getUserInfo()!=null||u.getPort()!=-1||u.getFragment()!=null)return false;
            if(pic)return (host.equals("design-milk.com")&&u.getPath().startsWith("/images/"))||
                (host.matches("static(-[0-9]{4})?\\.dezeen\\.com")&&u.getPath().startsWith("/uploads/"));
            return host.equals("design-milk.com")||host.equals("www.dezeen.com")||host.equals("dashboard.gooood.cn")||host.equals("www.gooood.cn");
        }catch(Exception e){return false;}
    }
    static byte[] read(InputStream in,int max)throws IOException{
        try(InputStream s=in;ByteArrayOutputStream out=new ByteArrayOutputStream()){
            byte[] buf=new byte[16384];int n;
            while((n=s.read(buf))!=-1){
                if(out.size()+n>max)throw new IOException("response too large");
                out.write(buf,0,n);
            }
            return out.toByteArray();
        }
    }
    private static byte[] request(String url,boolean image)throws IOException{
        for(int hops=0;hops<3;hops++){
            if(!allowed(url,image))throw new IOException("host");
            HttpURLConnection c=(HttpURLConnection)new URL(url).openConnection();
            c.setInstanceFollowRedirects(false);c.setConnectTimeout(7500);c.setReadTimeout(12500);
            c.setRequestProperty("User-Agent","Guanwu/2.0 Android RSS Reader");
            c.setRequestProperty("Accept",image?"image/jpeg,image/webp,image/png":"application/rss+xml,application/xml,text/xml,*/*");
            try{
                int code=c.getResponseCode();
                if(code==301||code==302||code==307||code==308){
                    String next=c.getHeaderField("Location");
                    if(next==null)throw new IOException("redirect");
                    url=new URL(new URL(url),next).toString();continue;
                }
                if(code!=200)throw new IOException("HTTP "+code);
                return read(c.getInputStream(),image?10*M:5*M);
            }finally{c.disconnect();}
        }
        throw new IOException("redirects");
    }
    static List<JSONObject> parse(int source,byte[] xml)throws Exception{
        String raw=new String(xml,StandardCharsets.UTF_8);
        if(raw.contains("<!DOCTYPE")||raw.contains("<!ENTITY"))throw new IOException("doctype");
        XmlPullParser p=Xml.newPullParser();
        p.setInput(new StringReader(raw));
        List<JSONObject> out=new ArrayList<>();
        Map<String,String> a=null;List<String> tags=new ArrayList<>();
        while(p.next()!=XmlPullParser.END_DOCUMENT){
            String name=p.getName();
            if(p.getEventType()==XmlPullParser.START_TAG){
                if("item".equals(name)){a=new HashMap<>();tags=new ArrayList<>();}
                else if(a!=null){
                    if("category".equals(name)&&tags.size()<24)tags.add(plain(p.nextText(),60));
                    else if("title link pubDate encoded description creator".contains(name))a.put(name,p.nextText());
                }
            }else if(p.getEventType()==XmlPullParser.END_TAG&&"item".equals(name)&&a!=null){
                try{
                    String url=a.get("link").trim().split("[?#]")[0].replaceFirst("/+$","");
                    if(!allowed(url,false))continue;
                    String title=plain(a.get("title"),180);
                    long t=ZonedDateTime.parse(a.get("pubDate").trim(),DateTimeFormatter.RFC_1123_DATE_TIME).toInstant().toEpochMilli();
                    if(title.isEmpty()||t>System.currentTimeMillis()+86400000L)continue;
                    String text=a.getOrDefault("encoded",a.getOrDefault("description",""));
                    String cats=String.join(" · ",tags);
                    String area=ZONES[source];
                    if(source==7)area=cats.contains("室内")?"room":cats.contains("建筑")?"arch":"more";
                    if(cats.matches("(?is).*(set and stage design|exhibition design|film sets).*"))area="stage";
                    Set<String> images=new LinkedHashSet<>();
                    Matcher match=PHOTO.matcher(text);
                    while(images.size()<48&&match.find()){
                        String path=match.group(1).replace("&amp;","&");
                        if(allowed(path,true)&&!path.matches("(?i).*(/logo-|banner-ad|tracking-pixel|newsletter-signup|\\.gif).*"))images.add(path);
                    }
                    String credit="";
                    Matcher by=Pattern.compile("(?i)(?:photography (?:is )?by|photos? by|image courtesy of)\\s+([^.!?\\n]{3,90})[.\\n]").matcher(plain(text,7600));
                    if(by.find())credit=by.group(1).trim();
                    JSONObject x=new JSONObject().put("id","net-"+key(url)).put("at",t).put("area",area)
                        .put("link",url).put("title",title).put("tags",cats).put("credit",credit)
                        .put("by",plain(a.getOrDefault("creator",""),60)).put("source",source)
                        .put("intro",plain(text,330)).put("images",new JSONArray(images));
                    out.add(x);
                }catch(Exception ignored){ /* An incomplete item must not discard other projects. */ }
                a=null;
            }
        }
        if(out.isEmpty())throw new IOException("no usable entries");
        return out;
    }
    // A WordPress feed can include several sizes of the same photograph.
    static JSONArray frames(JSONArray photos)throws Exception{
        if(photos.length()<2)return photos;
        Map<String,String> images=new LinkedHashMap<>();
        Map<String,Integer> quality=new HashMap<>();
        for(int i=0;i<photos.length();i++){
            String url=photos.getString(i);
            Matcher m=SIZE.matcher(url);
            boolean sized=m.find();
            int width=sized?Integer.parseInt(m.group(1)):5000;
            int height=sized?Integer.parseInt(m.group(2)):5000;
            String name=sized?m.replaceFirst(""):url;
            if(width*height>quality.getOrDefault(name,0)){
                images.put(name,url);
                quality.put(name,width*height);
            }
        }
        JSONArray result=new JSONArray();
        for(String k:images.keySet())if(quality.get(k)>150000)result.put(images.get(k));
        return result.length()>0?result:new JSONArray(images.values());
    }
    private static final Pattern SIZE=Pattern.compile("-(\\d{2,4})x(\\d{2,4})(?=\\.(?:jpe?g|webp|png)$)",Pattern.CASE_INSENSITIVE);
    private void publish(JSONObject data)throws Exception{
        JSONObject items=data.getJSONObject("data");
        JSONArray list=new JSONArray();
        Iterator<String> keys=items.keys();
        while(keys.hasNext()){
            JSONObject x=items.getJSONObject(keys.next());
            x.put("images",frames(x.getJSONArray("images")));
            JSONObject compact=new JSONObject(x,new String[]{"id","at","area","link","title","tags","credit","by","source","intro"});
            list.put(compact.put("count",x.getJSONArray("images").length()));
        }
        byte[] json=new JSONObject().put("items",list).put("issues",data.getJSONObject("issues"))
            .put("edits",data.optJSONObject("edits")).toString().getBytes(StandardCharsets.UTF_8);
        body=json;catalog=data;revision=System.currentTimeMillis();
    }
    private static JSONObject downloadIndex()throws Exception{
        URL url=new URL("https://raw.githubusercontent.com/zolicat/guanwu-weekly/main/index.json");
        HttpURLConnection c=(HttpURLConnection)url.openConnection();
        c.setInstanceFollowRedirects(false);c.setConnectTimeout(7500);c.setReadTimeout(12500);
        try{
            if(c.getResponseCode()!=200)throw new IOException("index");
            JSONObject index=new JSONObject(new String(read(c.getInputStream(),10*M),StandardCharsets.UTF_8));
            if(index.getInt("schema")!=1)throw new IOException("schema");
            return index.getJSONObject("issues");
        }finally{c.disconnect();}
    }
    private void sync()throws Exception{
        Future<JSONObject> index=readers.submit(Online::downloadIndex);
        List<Future<List<JSONObject>>> jobs=new ArrayList<>();
        for(int i=0;i<FEEDS.length;i++){
            final int id=i;
            jobs.add(readers.submit(()->parse(id,request(FEEDS[id],false))));
        }
        JSONObject items=catalog.has("data")?new JSONObject(catalog.getJSONObject("data").toString()):new JSONObject();
        JSONObject weeks=catalog.optJSONObject("issues");
        weeks=weeks==null?new JSONObject():new JSONObject(weeks.toString());
        int ok=0;
        StringBuilder notes=new StringBuilder();
        for(int i=0;i<jobs.size();i++){
            try{
                List<JSONObject> entries=jobs.get(i).get();
                ok++;
                notes.append(i+1).append("·").append(entries.size()).append("  ");
                for(JSONObject x:entries){
                    String id=x.getString("id");
                    JSONObject prev=items.optJSONObject(id);
                    if(prev==null || prev.optBoolean("stub") || (prev.getJSONArray("images").length()<2&&x.getJSONArray("images").length()>=2)){
                        x.put("images",frames(x.getJSONArray("images")));items.put(id,x);
                    }
                }
            }catch(Exception e){
                Throwable why=e.getCause()!=null?e.getCause():e;
                notes.append(i+1).append("·").append(why.getClass().getSimpleName());
                if(why.getMessage()!=null&&why.getMessage().matches("HTTP [0-9]+"))notes.append(why.getMessage());
                notes.append("  ");
            }
        }
        JSONObject edits=catalog.has("edits")?new JSONObject(catalog.getJSONObject("edits").toString()):new JSONObject();
        long now=System.currentTimeMillis();
        boolean cloud=false;
        try{
            JSONObject incoming=index.get();
            Weekly.accept(incoming,items,weeks,edits,now);
            cloud=edits.length()>0;
            notes.append("周刊·").append(edits.length());
        }catch(Exception ignored){notes.append("周刊暂不可用");}
        report=notes.toString();successes=ok;
        if(ok==0&&!cloud)return;
        Weekly.merge(items,weeks,now,ok);
        JSONObject data=new JSONObject().put("data",items).put("issues",weeks).put("edits",edits);
        FileOutputStream file=store.startWrite();
        try{
            file.write(data.toString().getBytes(StandardCharsets.UTF_8));store.finishWrite(file);
        }catch(Exception e){store.failWrite(file);throw e;}
        prefs.edit().putLong("at",now).putBoolean("partial",ok<4||!cloud).apply();
        publish(data);
        UpdateJob.notifyIssue(ctx,prefs,weeks,Weekly.cutoff(now));
    }

    private static WebResourceResponse serveBytes(String type,byte[] bytes){
        return new WebResourceResponse(type,type.equals("application/json")?"UTF-8":null,200,"OK",
            Collections.singletonMap("Cache-Control","no-store"),new ByteArrayInputStream(bytes));
    }
    WebResourceResponse serve(String path){
        if(path.equals("/live/list.json"))return serveBytes("application/json",body);
        Matcher m=ROUTE.matcher(path);
        if(m.matches()){
            try{
                String url=catalog.getJSONObject("data").getJSONObject(m.group(2)).getJSONArray("images").getString(Integer.parseInt(m.group(3)));
                String hash=key(url);
                synchronized(guards[(hash.hashCode()&0x7fffffff)%guards.length]){
                    return serveBytes("image/jpeg",image(url,hash,"small".equals(m.group(1))));
                }
            }catch(Exception ignored){failed.incrementAndGet();}
        }
        return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
    }
    private byte[] image(String url,String hash,boolean thumb)throws Exception{
        File full=new File(pictures,hash+".jpg"), dst=thumb?new File(pictures,hash+".small.jpg"):full;
        if(dst.isFile()){
            dst.setLastModified(System.currentTimeMillis());hits.incrementAndGet();
            return read(new FileInputStream(dst),12*M);
        }
        slots.acquire();
        try{
            byte[] b;
            if(thumb&&full.isFile()){b=read(new FileInputStream(full),12*M);hits.incrementAndGet();}
            else{b=request(url,true);fetched.incrementAndGet();}
            BitmapFactory.Options options=new BitmapFactory.Options();options.inJustDecodeBounds=true;
            BitmapFactory.decodeByteArray(b,0,b.length,options);
            int dimension=Math.max(options.outWidth,options.outHeight);
            if(Math.min(options.outWidth,options.outHeight)<96 || dimension>16000)throw new IOException("bad dimensions");
            options.inJustDecodeBounds=false;
            options.inSampleSize=1;
            while(dimension/options.inSampleSize>(thumb?680:2304))options.inSampleSize*=2;
            Bitmap bitmap=BitmapFactory.decodeByteArray(b,0,b.length,options);
            if(bitmap==null)throw new IOException("bad image");
            ByteArrayOutputStream jpeg=new ByteArrayOutputStream();
            try{if(!bitmap.compress(Bitmap.CompressFormat.JPEG,thumb?84:94,jpeg))throw new IOException("bad image");}
            finally{bitmap.recycle();}
            byte[] result=jpeg.toByteArray();
            try{
                File tmp=File.createTempFile("pic","part",pictures);
                try(FileOutputStream f=new FileOutputStream(tmp)){f.write(result);}
                if(!tmp.renameTo(dst))tmp.delete();
                if((fetched.get()+hits.get())%10==1)trim();
            }catch(IOException ignored){/* The live image remains viewable when storage is full. */}
            return result;
        }finally{slots.release();}
    }
    private synchronized void trim(){
        File[] files=pictures.listFiles((dir,name)->name.endsWith(".jpg"));
        if(files==null)return;
        long size=0;
        for(File f:files)size+=f.length();
        if(size<175L*M)return;
        Arrays.sort(files,Comparator.comparingLong(File::lastModified));
        for(File f:files){
            if(size<145L*M)break;
            long bytes=f.length();if(f.delete())size-=bytes;
        }
    }
}
