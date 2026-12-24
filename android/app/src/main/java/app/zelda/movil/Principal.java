package app.zelda.movil;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.provider.Settings;
import android.text.format.DateUtils;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.util.List;

/** Una sola pantalla: conectar, dar permiso y elegir de qué apps se leen avisos. */
public final class Principal extends Activity {
    private static final int TXT = Color.rgb(238, 241, 250), GRIS = Color.rgb(163, 173, 198), LIMA = Color.rgb(198, 244, 50), CAJA = Color.rgb(15, 21, 39);
    private LinearLayout raiz;

    @Override protected void onCreate(Bundle b) { super.onCreate(b); llave(getIntent()); }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); llave(i); pinta(); }
    @Override protected void onResume() { super.onResume(); pinta(); }

    /** El botón de Nova Agents abre zeldamovil://conectar?k=… Si ya está conectada no se cambia la llave: así ninguna otra página puede tocarla. */
    private void llave(Intent i) { android.net.Uri u = i == null ? null : i.getData(); if (u == null || !"zeldamovil".equals(u.getScheme()) || !Envio.datos(this).getString("llave", "").isEmpty()) return; String k = u.getQueryParameter("k"); if (k != null) guarda(k); }
    private boolean guarda(String k) {
        k = k.trim(); if (!k.matches("[0-9a-f]{64}")) return false; Envio.datos(this).edit().putString("llave", k).putString("error", "").commit(); Envio.programa(this, false);
        Envio.HILO.execute(() -> { Envio.manda(getApplicationContext()); runOnUiThread(this::pinta); }); return true;
    }
    private boolean permiso() { String s = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners"); return s != null && s.contains(new ComponentName(this, Avisos.class).flattenToString()); }

    private void pinta() {
        ScrollView sv = new ScrollView(this); sv.setFitsSystemWindows(true); raiz = new LinearLayout(this); raiz.setOrientation(LinearLayout.VERTICAL); int p = dp(20); raiz.setPadding(p, dp(40), p, dp(40)); sv.addView(raiz);
        boolean con = !Envio.datos(this).getString("llave", "").isEmpty(), per = permiso(); String err = Envio.datos(this).getString("error", ""); long u = Envio.datos(this).getLong("ultimo", 0);
        texto(raiz, "Zelda Móvil", 28, TXT, true); texto(raiz, "Le cuenta a Zelda quién te escribió y qué movió tu dinero. Tú eliges de qué apps.", 15, GRIS, false);

        LinearLayout a = caja(); texto(a, con ? "1. Conectada con Zelda" : "1. Conecta con Zelda", 18, TXT, true);
        texto(a, !con ? "En Nova Agents abre Tareas y Pendientes, Conexiones, y toca «Conectar mi celular». O pega aquí la llave:" : !err.isEmpty() ? err : u > 0 ? "Última vez que le mandé algo: " + DateUtils.getRelativeTimeSpanString(u) : "Conectando…", 14, GRIS, false);
        if (!con) { EditText t = new EditText(this); t.setHint("Llave"); t.setTextColor(TXT); t.setHintTextColor(GRIS); t.setSingleLine(true); a.addView(t); boton(a, "Guardar llave", v -> { if (guarda(t.getText().toString())) pinta(); else t.setError("Esa llave no está completa"); }); }
        else boton(a, "Desconectar", v -> { Envio.datos(this).edit().remove("llave").putString("fila", "[]").commit(); pinta(); });

        LinearLayout b = caja(); texto(b, per ? "2. Permiso activado" : "2. Dale permiso de leer avisos", 18, TXT, true);
        texto(b, per ? "Puedes quitarlo cuando quieras en los ajustes de Android." : "Activa «Zelda Móvil» en la lista. Si sale en gris: Ajustes, Aplicaciones, Zelda Móvil, menú de tres puntos, «Permitir ajustes restringidos», y vuelve aquí.", 14, GRIS, false);
        if (!per) boton(b, "Abrir permiso", v -> startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)));

        LinearLayout c = caja(); texto(c, "3. Elige tus apps", 18, TXT, true); texto(c, "Toca una app para cambiarla. Mensajes: te digo a quién contestar. Dinero: solo leo el monto, el tipo y el comercio.", 14, GRIS, false);
        PackageManager pm = getPackageManager(); List<ResolveInfo> L = pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0);
        L.removeIf(x -> x.activityInfo.packageName.equals(getPackageName())); L.sort((x, y) -> { boolean m = !Avisos.modo(this, x.activityInfo.packageName).isEmpty(), n = !Avisos.modo(this, y.activityInfo.packageName).isEmpty(); return m != n ? (m ? -1 : 1) : x.loadLabel(pm).toString().compareToIgnoreCase(y.loadLabel(pm).toString()); });
        for (ResolveInfo r : L) fila(c, r, pm);
        setContentView(sv);
    }
    private void fila(LinearLayout c, ResolveInfo r, PackageManager pm) {
        String pk = r.activityInfo.packageName; LinearLayout f = new LinearLayout(this); f.setGravity(Gravity.CENTER_VERTICAL); f.setMinimumHeight(dp(56)); ImageView i = new ImageView(this); i.setImageDrawable(r.loadIcon(pm)); f.addView(i, new LinearLayout.LayoutParams(dp(36), dp(36)));
        TextView n = new TextView(this); n.setText(r.loadLabel(pm)); n.setTextColor(TXT); n.setTextSize(15); n.setPadding(dp(12), 0, dp(8), 0); f.addView(n, new LinearLayout.LayoutParams(0, -2, 1)); TextView e = new TextView(this); e.setTextSize(14); estado(e, pk); f.addView(e);
        f.setOnClickListener(v -> { String m = Avisos.modo(this, pk), s = m.isEmpty() ? "msg" : m.equals("msg") ? "money" : ""; Envio.datos(this).edit().putString("app:" + pk, s).commit(); estado(e, pk); }); c.addView(f);
    }
    private void estado(TextView e, String pk) { String m = Avisos.modo(this, pk); e.setText(m.equals("msg") ? "Mensajes" : m.equals("money") ? "Dinero" : "No leer"); e.setTextColor(m.isEmpty() ? GRIS : LIMA); e.setTypeface(null, m.isEmpty() ? Typeface.NORMAL : Typeface.BOLD); }
    private LinearLayout caja() { LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); GradientDrawable g = new GradientDrawable(); g.setColor(CAJA); g.setCornerRadius(dp(22)); l.setBackground(g); int p = dp(18); l.setPadding(p, p, p, p); LinearLayout.LayoutParams q = new LinearLayout.LayoutParams(-1, -2); q.topMargin = dp(16); raiz.addView(l, q); return l; }
    private void texto(LinearLayout l, String s, int t, int color, boolean b) { TextView v = new TextView(this); v.setText(s); v.setTextSize(t); v.setTextColor(color); if (b) v.setTypeface(null, Typeface.BOLD); v.setPadding(0, dp(3), 0, dp(5)); l.addView(v); }
    private void boton(LinearLayout l, String s, View.OnClickListener f) { Button b = new Button(this); b.setText(s); b.setAllCaps(false); b.setTextColor(Color.rgb(10, 13, 5)); GradientDrawable g = new GradientDrawable(); g.setColor(LIMA); g.setCornerRadius(dp(24)); b.setBackground(g); LinearLayout.LayoutParams q = new LinearLayout.LayoutParams(-1, dp(48)); q.topMargin = dp(10); l.addView(b, q); b.setOnClickListener(f); }
    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }
}
