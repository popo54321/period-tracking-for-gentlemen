package io.github.popo54321.cycleapp;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.provider.Settings;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.time.LocalDateTime;
import java.time.ZoneId;

/**
 * Notifications at times the page chose. The page hands over its whole list, [{at: "2027-01-09T09:00", kind, text}], and
 * this keeps it and shows each one when its time comes. It all happens on the phone.
 * Android forgets its alarms when the phone restarts, so this also runs then, and when the clock or time zone changes.
 */
public final class Reminders extends BroadcastReceiver {

    private static final String CHANNEL = "reminders", LIST = "list", SHOWN_UP_TO = "shown-up-to";
    /** After a phone was off for a while, an older reminder is no use any more. */
    private static final long STILL_USEFUL_MS = 12 * 3600_000L;

    private static SharedPreferences prefs(Context context) { return context.getSharedPreferences("reminders", Context.MODE_PRIVATE); }

    private static NotificationManager notifications(Context context) { return (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE); }

    static boolean mayShow(Context context) {
        NotificationManager manager = notifications(context);
        if (!manager.areNotificationsEnabled()) return false;
        NotificationChannel channel = manager.getNotificationChannel(CHANNEL);
        return channel == null || channel.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    /** Whether Android will show its own question. Before Android 13 there was none, and notifications start out allowed. */
    static boolean canAsk(Context context) {
        return Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED;
    }

    static Intent phoneSettings(Context context) {
        return new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.getPackageName());
    }

    /** Replaces the whole list. */
    static synchronized void keep(Context context, String list) {
        prefs(context).edit().putString(LIST, list).commit();
        planNext(context);
    }

    /** She has opened the app, so there's nothing left to remind her of. */
    static void clear(Context context) { notifications(context).cancelAll(); }

    private static JSONArray list(Context context) {
        try { return new JSONArray(prefs(context).getString(LIST, "[]")); } catch (JSONException e) { return new JSONArray(); }
    }

    private static long timeOf(JSONObject reminder) throws JSONException {
        return LocalDateTime.parse(reminder.getString("at")).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
    }

    private static void planNext(Context context) {
        long now = System.currentTimeMillis(), next = Long.MAX_VALUE;
        JSONArray all = list(context);
        for (int i = 0; i < all.length(); i++) {
            try {
                long at = timeOf(all.getJSONObject(i));
                if (at > now && at < next) next = at;
            } catch (JSONException | RuntimeException e) { /* One that can't be read is left out. */ }
        }
        AlarmManager alarms = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        PendingIntent ring = PendingIntent.getBroadcast(context, 0, new Intent(context, Reminders.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (next == Long.MAX_VALUE) alarms.cancel(ring);
        else if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, ring);
        else alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, ring);
    }

    @Override
    public void onReceive(Context context, Intent why) {
        synchronized (Reminders.class) {
            long now = System.currentTimeMillis();
            long after = Math.max(Math.min(prefs(context).getLong(SHOWN_UP_TO, 0), now), now - STILL_USEFUL_MS);
            JSONArray all = list(context);
            for (int i = 0; i < all.length(); i++) {
                try {
                    JSONObject reminder = all.getJSONObject(i);
                    long at = timeOf(reminder);
                    if (at > after && at <= now) show(context, reminder.getString("kind"), reminder.getString("text"));
                } catch (JSONException | RuntimeException e) { /* One that can't be read is left out. */ }
            }
            prefs(context).edit().putLong(SHOWN_UP_TO, now).commit();
            planNext(context);
        }
    }

    private static void show(Context context, String kind, String text) {
        NotificationManager manager = notifications(context);
        manager.createNotificationChannel(new NotificationChannel(CHANNEL, "Reminders", NotificationManager.IMPORTANCE_DEFAULT));
        PendingIntent open = PendingIntent.getActivity(context, 0, new Intent(context, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE);
        String app = context.getApplicationInfo().loadLabel(context.getPackageManager()).toString();
        // On a phone that hides private notifications while it's locked, only the app's name shows.
        Notification whileLocked = new Notification.Builder(context, CHANNEL).setSmallIcon(icon(context)).setContentTitle(app).build();
        manager.notify(kind, 1, new Notification.Builder(context, CHANNEL).setSmallIcon(icon(context)).setContentTitle(app).setContentText(text)
            .setStyle(new Notification.BigTextStyle().bigText(text)).setContentIntent(open).setAutoCancel(true)
            .setVisibility(Notification.VISIBILITY_PRIVATE).setPublicVersion(whileLocked).build());
    }

    private static int icon(Context context) {
        int own = context.getResources().getIdentifier("icon_reminder", "drawable", context.getPackageName());
        return own != 0 ? own : context.getApplicationInfo().icon;
    }
}
