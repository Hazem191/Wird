package com.wird.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;

public class ReminderReceiver extends BroadcastReceiver {

    public static final String CHANNEL = "wird_reminders";

    @Override
    public void onReceive(Context ctx, Intent intent) {
        int id = intent.getIntExtra("rid", 1);
        String title = intent.getStringExtra("title");
        String body = intent.getStringExtra("body");
        int mask = intent.getIntExtra("days", 127);

        Calendar now = Calendar.getInstance();
        int dow = now.get(Calendar.DAY_OF_WEEK);
        int bit = 1 << (dow - 1);
        if ((mask & bit) == 0) return;

        NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
        Intent open = new Intent(ctx, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int pflags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= 23) pflags |= PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pi = PendingIntent.getActivity(ctx, id, open, pflags);

        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            b = new Notification.Builder(ctx, CHANNEL);
        } else {
            b = new Notification.Builder(ctx);
        }
        b.setContentTitle(title == null ? "وِرد" : title)
                .setContentText(body == null ? "وقت الورد — افتح التطبيق لتعرف مهامك اليوم" : body)
                .setSmallIcon(android.R.drawable.ic_menu_agenda)
                .setAutoCancel(true)
                .setContentIntent(pi);
        nm.notify(id, b.build());
    }

    public static void scheduleAll(Context ctx, JSONArray arr) {
        AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
        for (int i = 1; i <= 12; i++) {
            Intent in = new Intent(ctx, ReminderReceiver.class);
            int f = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= 23) f |= PendingIntent.FLAG_IMMUTABLE;
            PendingIntent pi = PendingIntent.getBroadcast(ctx, i, in, f);
            am.cancel(pi);
        }
        for (int i = 0; i < arr.length() && i < 12; i++) {
            try {
                JSONObject o = arr.getJSONObject(i);
                if (!o.optBoolean("enabled", true)) continue;
                int id = o.optInt("id", i + 1);
                int hour = o.optInt("hour", 6);
                int minute = o.optInt("minute", 0);
                int mask = o.optInt("days", 127);
                Intent in = new Intent(ctx, ReminderReceiver.class);
                in.putExtra("rid", id);
                in.putExtra("title", o.optString("title", "وِرد"));
                in.putExtra("body", o.optString("body", ""));
                in.putExtra("days", mask);
                int f = PendingIntent.FLAG_UPDATE_CURRENT;
                if (Build.VERSION.SDK_INT >= 23) f |= PendingIntent.FLAG_IMMUTABLE;
                PendingIntent pi = PendingIntent.getBroadcast(ctx, id, in, f);
                Calendar c = Calendar.getInstance();
                c.set(Calendar.HOUR_OF_DAY, hour);
                c.set(Calendar.MINUTE, minute);
                c.set(Calendar.SECOND, 0);
                if (c.getTimeInMillis() <= System.currentTimeMillis()) {
                    c.add(Calendar.DAY_OF_YEAR, 1);
                }
                am.setInexactRepeating(AlarmManager.RTC_WAKEUP, c.getTimeInMillis(),
                        AlarmManager.INTERVAL_DAY, pi);
            } catch (Exception e) { }
        }
    }

    public static void rescheduleAll(Context ctx) {
        SharedPreferences sp = ctx.getSharedPreferences(MainActivity.PREFS, Context.MODE_PRIVATE);
        String json = sp.getString("reminders", null);
        if (json == null) return;
        try {
            scheduleAll(ctx, new JSONArray(json));
        } catch (Exception e) { }
    }
}
