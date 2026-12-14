package dz.anrsh.daleelak;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import androidx.core.app.NotificationCompat;
public class AdhanPlaybackService extends Service {
  private static final String CHANNEL="daleel_adhan_playback";
  private static final int NOTIFICATION_ID=9182;
  private static final String ACTION_STOP="dz.anrsh.daleelak.STOP_ADHAN";
  private MediaPlayer player;
  public static void start(Context context,String url,float volume){
    Intent intent=new Intent(context,AdhanPlaybackService.class);
    intent.putExtra("url",url); intent.putExtra("volume",Math.max(0f,Math.min(1f,volume)));
    if(Build.VERSION.SDK_INT>=26)context.startForegroundService(intent); else context.startService(intent);
  }
  @Override public int onStartCommand(Intent intent,int flags,int startId){
    createChannel();
    if(intent!=null && ACTION_STOP.equals(intent.getAction())){
      stopPlayer(); stopForeground(true); stopSelf(); return START_NOT_STICKY;
    }
    String url=intent==null?null:intent.getStringExtra("url");
    float volume=intent==null?1f:intent.getFloatExtra("volume",1f);
    if(url==null || !url.startsWith("https://")){stopSelf();return START_NOT_STICKY;}
    startForeground(NOTIFICATION_ID,buildNotification());
    stopPlayer();
    try{
      player=new MediaPlayer();
      player.setWakeMode(getApplicationContext(),PowerManager.PARTIAL_WAKE_LOCK);
      player.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM)
        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build());
      player.setVolume(volume,volume); player.setDataSource(url);
      player.setOnPreparedListener(MediaPlayer::start);
      player.setOnCompletionListener(mp->{stopPlayer();stopForeground(true);stopSelf();});
      player.setOnErrorListener((mp,what,extra)->{stopPlayer();stopForeground(true);stopSelf();return true;});
      player.prepareAsync();
    }catch(Exception error){stopPlayer();stopForeground(true);stopSelf();}
    return START_NOT_STICKY;
  }
  private Notification buildNotification(){
    Intent stop=new Intent(this,AdhanPlaybackService.class).setAction(ACTION_STOP);
    PendingIntent pending=PendingIntent.getService(this,9183,stop,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    return new NotificationCompat.Builder(this,CHANNEL).setSmallIcon(getApplicationInfo().icon)
      .setContentTitle("دليلك الديني").setContentText("الأذان يعمل الآن").setOngoing(true)
      .setOnlyAlertOnce(true).addAction(android.R.drawable.ic_media_pause,"إيقاف الأذان",pending).build();
  }
  private void createChannel(){
    if(Build.VERSION.SDK_INT>=26){
      NotificationChannel channel=new NotificationChannel(CHANNEL,"تشغيل الأذان",NotificationManager.IMPORTANCE_LOW);
      channel.setDescription("تشغيل تسجيل الأذان في الخلفية");
      getSystemService(NotificationManager.class).createNotificationChannel(channel);
    }
  }
  private void stopPlayer(){
    if(player!=null){try{if(player.isPlaying())player.stop();}catch(Exception ignored){}
      try{player.release();}catch(Exception ignored){} player=null;}
  }
  @Override public void onDestroy(){stopPlayer();super.onDestroy();}
  @Override public IBinder onBind(Intent intent){return null;}
}