package app.zelda.movil;

import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Guarda en fila lo que se va a mandar: si no hay internet, sale en cuanto regrese. Nada se pierde ni se manda dos veces. */
final class Envio {
    private static final String URL_ZELDA = "https://sala-exito.soobroon.workers.dev/personal/ingest";
    static final ExecutorService HILO = Executors.newSingleThreadExecutor();
    private Envio() {}

    static SharedPreferences datos(Context c) { return c.getSharedPreferences("zelda", Context.MODE_PRIVATE); }

    static synchronized void agrega(Context c, String lista, JSONObject o) {
        try {
            JSONArray a = new JSONArray(datos(c).getString("fila", "[]")), b = new JSONArray();
            for (int i = Math.max(0, a.length() - 199); i < a.length(); i++) b.put(a.get(i));
            b.put(new JSONObject().put("l", lista).put("o", o)); datos(c).edit().putString("fila", b.toString()).commit();
        } catch (JSONException e) { datos(c).edit().putString("fila", "[]").commit(); }
        HILO.execute(() -> { if (!manda(c)) programa(c, true); });
    }
    private static synchronized JSONArray fila(Context c) { try { return new JSONArray(datos(c).getString("fila", "[]")); } catch (JSONException e) { return new JSONArray(); } }
    private static synchronized void quita(Context c, int n) throws JSONException {
        JSONArray a = new JSONArray(datos(c).getString("fila", "[]")), b = new JSONArray(); for (int i = n; i < a.length(); i++) b.put(a.get(i)); datos(c).edit().putString("fila", b.toString()).commit();
    }

    /** Siempre se llama desde HILO. Sin nada en la fila manda solo la señal de vida. */
    static boolean manda(Context c) {
        String llave = datos(c).getString("llave", ""); if (llave.isEmpty()) return true;
        HttpURLConnection h = null;
        try {
            JSONArray a = fila(c), notis = new JSONArray(), dinero = new JSONArray(); int n = Math.min(40, a.length());
            for (int i = 0; i < n; i++) { JSONObject x = a.getJSONObject(i); ("money".equals(x.getString("l")) ? dinero : notis).put(x.getJSONObject("o")); }
            byte[] cuerpo = new JSONObject().put("notis", notis).put("money", dinero).toString().getBytes(StandardCharsets.UTF_8);
            h = (HttpURLConnection) new URL(URL_ZELDA).openConnection(); h.setConnectTimeout(15000); h.setReadTimeout(20000); h.setRequestMethod("POST"); h.setDoOutput(true);
            h.setRequestProperty("content-type", "application/json"); h.setRequestProperty("authorization", "Bearer " + llave); h.getOutputStream().write(cuerpo);
            int r = h.getResponseCode();
            if (r == 200) { quita(c, n); datos(c).edit().putLong("ultimo", System.currentTimeMillis()).putString("error", "").apply(); return n >= a.length() || manda(c); }
            datos(c).edit().putString("error", r == 401 ? "La llave ya no sirve: vuelve a conectar desde Nova Agents" : "Zelda no contestó (" + r + ")").apply(); return r == 401;
        } catch (Exception e) { datos(c).edit().putString("error", "Sin conexión: se reintenta solo").apply(); return false; }
        finally { if (h != null) h.disconnect(); }
    }

    static void programa(Context c, boolean pronto) {
        JobScheduler s = c.getSystemService(JobScheduler.class); if (s == null) return;
        JobInfo.Builder b = new JobInfo.Builder(pronto ? 2 : 1, new ComponentName(c, Latido.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY);
        if (pronto) b.setMinimumLatency(60000); else b.setPeriodic(6 * 3600000L).setPersisted(true);
        s.schedule(b.build());
    }
}
