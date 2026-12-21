package studio.guanwu.design;

import java.time.*;
import java.time.temporal.TemporalAdjusters;
import java.util.*;
import org.json.*;

/** The closing interval is (last Sunday at 18:00, this Sunday at 18:00], Beijing time. */
final class Weekly {
    static final ZoneId ZONE=ZoneId.of("Asia/Shanghai");
    static String cutoff(long now){
        ZonedDateTime date=Instant.ofEpochMilli(now).atZone(ZONE);
        LocalDate sun=date.toLocalDate().with(TemporalAdjusters.previousOrSame(DayOfWeek.SUNDAY));
        if(date.isBefore(sun.atTime(18,0).atZone(ZONE)))sun=sun.minusWeeks(1);
        return sun.toString();
    }
    static long next(long now){
        return LocalDate.parse(cutoff(now)).plusWeeks(1).atTime(18,0).atZone(ZONE).toInstant().toEpochMilli();
    }
    static final Map<String,Integer> LIMITS=new LinkedHashMap<>();
    static {LIMITS.put("room",5);LIMITS.put("arch",4);LIMITS.put("stage",4);LIMITS.put("more",3);}
    static void merge(JSONObject items,JSONObject archive,long now,int ok)throws Exception{
        String latest=cutoff(now);
        Map<String,List<JSONObject>> groups=new TreeMap<>();
        Set<String> used=new HashSet<>();
        for(Iterator<String> it=archive.keys();it.hasNext();){
            JSONArray ids=archive.getJSONArray(it.next());
            for(int i=0;i<ids.length();i++)used.add(ids.getString(i));
        }
        for(Iterator<String> it=items.keys();it.hasNext();){
            JSONObject a=items.getJSONObject(it.next());
            String date=cutoff(a.getLong("at")-1);
            date=LocalDate.parse(date).plusWeeks(1).toString();
            if(date.compareTo(latest)>0||archive.has(date)||used.contains(a.getString("id")))continue;
            groups.computeIfAbsent(date,k->new ArrayList<>()).add(a);
        }
        // An outage should not freeze an incomplete digest forever.
        if(ok<4)return;
        for(Map.Entry<String,List<JSONObject>> g:groups.entrySet()){
            List<JSONObject> entries=g.getValue();
            entries.sort(Comparator.comparingInt(Weekly::score).reversed()
                .thenComparing((JSONObject o)->-o.optLong("at")).thenComparing(o->o.optString("id")));
            if(entries.size()<2)continue;
            JSONArray ids=new JSONArray();
            for(String section:LIMITS.keySet()){
                int left=LIMITS.get(section);
                for(JSONObject a:entries)if(left>0&&a.getString("area").equals(section)){
                    ids.put(a.getString("id"));left--;
                }
            }
            if(ids.length()>0)archive.put(g.getKey(),ids);
        }
    }
    static void accept(JSONObject index,JSONObject items,JSONObject archive,JSONObject edits,long now)throws Exception{
        String latest=cutoff(now);
        for(Iterator<String> it=index.keys();it.hasNext();){
            String d=it.next();
            if(d.compareTo(latest)>0||!d.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}"))continue;
            try{
                LocalDate date=LocalDate.parse(d);
                if(date.getDayOfWeek()!=DayOfWeek.SUNDAY)continue;
                JSONObject issue=index.getJSONObject(d);
                JSONArray arr=issue.getJSONArray("entries"),ids=new JSONArray();
                if(arr.length()==0||arr.length()>16)continue;
                Map<String,JSONObject> add=new LinkedHashMap<>();
                for(int i=0;i<arr.length();i++){
                    JSONObject a=arr.getJSONObject(i);
                    String id=a.getString("id"),link=a.getString("link");
                    int source=a.getInt("source");
                    if(!Online.allowed(link,false)||!id.equals("net-"+Online.key(link))||add.containsKey(id)
                        ||source<0||source>=Online.FEEDS.length||!LIMITS.containsKey(a.getString("area"))
                        ||!cutoff(a.getLong("at")-1).equals(date.minusWeeks(1).toString()))break;
                    JSONArray photos=a.getJSONArray("images");
                    if(photos.length()>48||a.getString("title").length()>350||a.optString("tags").length()>2500)break;
                    for(int j=0;j<photos.length();j++)if(!Online.allowed(photos.getString(j),true))throw new IllegalArgumentException();
                    add.put(id,new JSONObject(a,new String[]{"id","at","area","link","source","title","tags","images"})
                        .put("stub",true).put("credit","").put("by","").put("intro",""));
                    ids.put(id);
                }
                if(ids.length()!=arr.length())continue;
                JSONObject text=new JSONObject().put("backfill",issue.optBoolean("backfill"));
                for(String field:new String[]{"title","guide","task"}){
                    String s=issue.getString(field);
                    if(s.length()>1500)throw new IllegalArgumentException();
                    text.put(field,s);
                }
                if(edits.has(d)&&!ids.toString().equals(archive.optString(d)))continue;
                for(String key:add.keySet())if(!items.has(key))items.put(key,add.get(key));
                archive.put(d,ids);edits.put(d,text);
            }catch(Exception ignored){/* Ignore a malformed issue without replacing its local fallback. */}
        }
    }
    private static int score(JSONObject x){
        String t=x.optString("title").toLowerCase(Locale.ROOT);
        return Math.min(x.optJSONArray("images").length(),9)+(t.matches(".*(best |top |roundup|most.read|week in|awards|giveaway).*")?-6:0);
    }
}
