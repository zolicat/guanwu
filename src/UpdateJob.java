package studio.guanwu.design;

import android.app.*;
import android.app.job.*;
import android.content.*;
import android.os.Build;
import org.json.JSONObject;

public final class UpdateJob extends JobService {
    private static final int PERIODIC=2101, SUNDAY=2102;
    private static final String CHANNEL="weekly-v2";
    static void schedule(Context c){
        JobScheduler js=c.getSystemService(JobScheduler.class);
        if(js==null)return;
        ComponentName me=new ComponentName(c,UpdateJob.class);
        if(js.getPendingJob(PERIODIC)==null)js.schedule(new JobInfo.Builder(PERIODIC,me)
            .setPeriodic(6*3600000L).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build());
        if(js.getPendingJob(SUNDAY)==null)atSunday(c);
    }
    private static void atSunday(Context c){
        long now=System.currentTimeMillis(),delay=Weekly.next(now)-now;
        c.getSystemService(JobScheduler.class).schedule(new JobInfo.Builder(SUNDAY,new ComponentName(c,UpdateJob.class))
            .setMinimumLatency(delay).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true).build());
    }
    static void notifyIssue(Context ctx,SharedPreferences prefs,JSONObject issues,String key){
        if(!prefs.getBoolean("alerts",false)||!issues.has(key)||key.equals(prefs.getString("notified","")))return;
        if(Build.VERSION.SDK_INT>=33 && ctx.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=0)return;
        NotificationManager manager=ctx.getSystemService(NotificationManager.class);
        if(manager==null||!manager.areNotificationsEnabled())return;
        manager.createNotificationChannel(new NotificationChannel(CHANNEL,"本周设计",NotificationManager.IMPORTANCE_DEFAULT));
        PendingIntent open=PendingIntent.getActivity(ctx,12,new Intent(ctx,MainActivity.class).setAction("studio.guanwu.WEEK")
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
        manager.notify(306,new Notification.Builder(ctx,CHANNEL).setSmallIcon(R.drawable.press)
            .setContentTitle("本周设计 · "+key).setContentText("本期收录 "+issues.optJSONArray(key).length()+" 个设计项目，点击阅读")
            .setContentIntent(open).setAutoCancel(true).build());
        prefs.edit().putString("notified",key).apply();
    }
    @Override public boolean onStartJob(JobParameters p){
        Online.get(this).start(true,()->getMainExecutorCompat(p));
        return true;
    }
    private void getMainExecutorCompat(JobParameters p){
        new android.os.Handler(getMainLooper()).post(()->{
            jobFinished(p,false);
            if(p.getJobId()==SUNDAY)atSunday(this);
        });
    }
    @Override public boolean onStopJob(JobParameters p){return true;}
}
