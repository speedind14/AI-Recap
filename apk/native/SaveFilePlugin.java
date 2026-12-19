package com.recapstudio.app;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

/** JS ကနေ ဖိုင်ကို အပိုင်းလိုက် (chunk) ပို့ပြီး Downloads/RecapStudio ထဲ သိမ်းပေးမယ့် plugin */
@CapacitorPlugin(name = "SaveFile")
public class SaveFilePlugin extends Plugin {

    private static class Session {
        OutputStream out;
        Uri uri;
        File file;
        String name;
    }

    private final Map<String, Session> sessions = new HashMap<>();

    @PluginMethod
    public void begin(PluginCall call) {
        String name = call.getString("name", "recap.bin");
        String mime = call.getString("mime", "application/octet-stream");
        try {
            Session s = new Session();
            s.name = name;
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/RecapStudio");
                v.put(MediaStore.MediaColumns.IS_PENDING, 1);
                ContentResolver r = getContext().getContentResolver();
                s.uri = r.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (s.uri == null) {
                    call.reject("MediaStore insert failed");
                    return;
                }
                s.out = r.openOutputStream(s.uri);
            } else {
                File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "RecapStudio");
                if (!dir.exists()) dir.mkdirs();
                s.file = new File(dir, name);
                s.out = new FileOutputStream(s.file);
            }
            if (s.out == null) {
                call.reject("cannot open output stream");
                return;
            }
            String id = UUID.randomUUID().toString();
            synchronized (sessions) { sessions.put(id, s); }
            JSObject ret = new JSObject();
            ret.put("id", id);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    @PluginMethod
    public void write(PluginCall call) {
        String id = call.getString("id");
        String data = call.getString("data");
        Session s;
        synchronized (sessions) { s = sessions.get(id); }
        if (s == null || data == null) {
            call.reject("bad session");
            return;
        }
        try {
            s.out.write(Base64.decode(data, Base64.DEFAULT));
            call.resolve();
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    @PluginMethod
    public void end(PluginCall call) {
        String id = call.getString("id");
        Session s;
        synchronized (sessions) { s = sessions.remove(id); }
        if (s == null) {
            call.reject("bad session");
            return;
        }
        try {
            s.out.flush();
            s.out.close();
            if (s.uri != null) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.IS_PENDING, 0);
                getContext().getContentResolver().update(s.uri, v, null, null);
            }
            JSObject ret = new JSObject();
            ret.put("path", "Downloads/RecapStudio/" + s.name);
            call.resolve(ret);
        } catch (Exception e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    @PluginMethod
    public void abort(PluginCall call) {
        String id = call.getString("id");
        Session s;
        synchronized (sessions) { s = sessions.remove(id); }
        if (s != null) {
            try { s.out.close(); } catch (Exception ignored) { }
            try {
                if (s.uri != null) getContext().getContentResolver().delete(s.uri, null, null);
                if (s.file != null) s.file.delete();
            } catch (Exception ignored) { }
        }
        call.resolve();
    }
}
