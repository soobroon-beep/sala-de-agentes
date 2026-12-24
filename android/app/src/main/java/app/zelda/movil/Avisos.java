package app.zelda.movil;

import android.app.Notification;
import android.content.ComponentName;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.os.Parcelable;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import java.util.List;
import org.json.JSONException;
import org.json.JSONObject;

/** Lee avisos SOLO de las apps que elegiste. Los códigos de verificación se tiran aquí mismo y de los bancos sale solo el monto, el tipo y el comercio. */
public final class Avisos extends NotificationListenerService {
    @Override public void onListenerConnected() { Envio.programa(this, false); Envio.HILO.execute(() -> Envio.manda(getApplicationContext())); }
    @Override public void onListenerDisconnected() { requestRebind(new ComponentName(this, Avisos.class)); }

    @Override public void onNotificationPosted(StatusBarNotification s) {
        String modo = modo(this, s.getPackageName()); Notification n = s.getNotification();
        if (modo.isEmpty() || (n.flags & (Notification.FLAG_GROUP_SUMMARY | Notification.FLAG_ONGOING_EVENT)) != 0) return;
        Bundle e = n.extras; String titulo = texto(e, Notification.EXTRA_TITLE), cuerpo = texto(e, Notification.EXTRA_BIG_TEXT); if (cuerpo.isEmpty()) cuerpo = texto(e, Notification.EXTRA_TEXT);
        long at = s.getPostTime(); String app = nombre(s.getPackageName());
        try {
            if ("money".equals(modo)) {
                Reglas.Mov m = Reglas.dinero(titulo + ". " + cuerpo); if (m == null || repetido("m" + s.getKey() + m.monto + m.tipo, at)) return;
                Envio.agrega(this, "money", new JSONObject().put("kind", m.tipo).put("amt", m.monto).put("who", m.quien).put("bank", app).put("at", at)); return;
            }
            if (e.getBoolean(Notification.EXTRA_IS_GROUP_CONVERSATION, false) || titulo.isEmpty() || titulo.equalsIgnoreCase(app)) return; // grupos y avisos de la propia app
            boolean mio = false; Parcelable[] ps = e.getParcelableArray(Notification.EXTRA_MESSAGES);
            if (ps != null && ps.length > 0) { List<Notification.MessagingStyle.Message> L = Notification.MessagingStyle.Message.getMessagesFromBundleArray(ps); if (!L.isEmpty()) { Notification.MessagingStyle.Message u = L.get(L.size() - 1); at = u.getTimestamp() > 0 ? u.getTimestamp() : at; mio = u.getSenderPerson() == null; if (u.getText() != null) cuerpo = u.getText().toString(); } }
            if (mio) { seFue(s.getKey()); return; } // contestaste desde la misma notificación
            if (Reglas.esCodigo(titulo + " " + cuerpo) || repetido("w" + s.getKey(), at)) return;
            JSONObject o = new JSONObject().put("cat", "msg").put("app", app).put("title", Reglas.tapa(titulo)).put("text", corta(Reglas.tapa(cuerpo))).put("at", at);
            Envio.datos(this).edit().putString("k" + s.getKey(), o.toString()).apply(); Envio.agrega(this, "notis", o);
        } catch (JSONException x) { /* un aviso raro se ignora */ }
    }
    @Override public void onNotificationRemoved(StatusBarNotification s, RankingMap r, int razon) {
        if (razon == REASON_CLICK || razon == REASON_APP_CANCEL) seFue(s.getKey()); // la abriste o la leíste en otro lado; si solo la deslizaste, sigue pendiente
    }
    private void seFue(String k) {
        String j = Envio.datos(this).getString("k" + k, ""); if (j.isEmpty()) return; Envio.datos(this).edit().remove("k" + k).apply();
        try { Envio.agrega(this, "notis", new JSONObject(j).put("gone", System.currentTimeMillis())); } catch (JSONException x) { /* nada */ }
    }
    private boolean repetido(String k, long at) { SharedPreferences d = Envio.datos(this); if (d.getLong("t" + k, 0) == at) return true; d.edit().putLong("t" + k, at).apply(); return false; }
    private String nombre(String p) { try { PackageManager m = getPackageManager(); return m.getApplicationLabel(m.getApplicationInfo(p, 0)).toString(); } catch (PackageManager.NameNotFoundException x) { return p; } }
    private static String texto(Bundle b, String k) { CharSequence c = b.getCharSequence(k); return c == null ? "" : c.toString().trim(); }
    private static String corta(String s) { return s.length() > 200 ? s.substring(0, 199) + "…" : s; }
    /** "" = no se lee · "msg" = mensajes · "money" = dinero */
    static String modo(android.content.Context c, String p) { return Envio.datos(c).getString("app:" + p, p.equals("com.whatsapp") || p.equals("com.whatsapp.w4b") ? "msg" : ""); }
}
