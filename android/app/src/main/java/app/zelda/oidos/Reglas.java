package app.zelda.oidos;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Las mismas reglas del servidor (worker/zelda.mjs), sin nada de Android para poder probarlas. */
final class Reglas {
    private static final int I = Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE;
    private static final Pattern COD = Pattern.compile("(?<!\\p{L})(c[oó]digos?(?! postal)|codes?|otp|token|clave din[aá]mica|verificaci[oó]n|verification|one[- ]time|nip|pin)(?!\\p{L})", I);
    private static final Pattern DIG = Pattern.compile("(^|[^\\d$.,])\\d{3}[\\s-]?\\d{1,5}(?![\\d.,]*\\d)");
    private static final Pattern M1 = Pattern.compile("(?:\\$|MXN\\s?|USD\\s?)\\s?(\\d{1,3}(?:,\\d{3})+(?:\\.\\d{1,2})?|\\d+(?:\\.\\d{1,2})?)", I);
    private static final Pattern M2 = Pattern.compile("(\\d{1,3}(?:,\\d{3})+(?:\\.\\d{1,2})?|\\d+(?:\\.\\d{1,2})?)\\s?(?:pesos|MXN)", I);
    private static final Pattern MAL = Pattern.compile("(rechazad|declinad|no (?:fue|se) (?:proces|realiz)|cancelad|insuficiente)", I);
    private static final Pattern ENTRA = Pattern.compile("(recibiste|te (?:depositaron|transfirieron|enviaron|abonaron)|dep[oó]sito (?:recibido|en tu|a tu)|abono|transferencia recibida|has recibido|devoluci[oó]n|reembolso|bonificaci[oó]n)", I);
    private static final Pattern SALE = Pattern.compile("(compra|cargo|pagaste|retiro|enviaste|transferiste|transferencia (?:enviada|realizada)|pago (?:realizado|con|en|a|de)|gastaste|domiciliaci[oó]n)", I);
    private static final Pattern PROMO = Pattern.compile("(hasta|gana|promoci[oó]n|descuento|aprovecha|pr[eé]stamo|cr[eé]dito preaprobado|meses sin intereses disponibles|oferta)", I);
    private static final Pattern DEVERAS = Pattern.compile("(compra|cargo|retiro) (?:por|de) ", I);
    private static final Pattern QUIEN = Pattern.compile("(?<![\\p{L}\\d_])(?:en|a|de|con)\\s+([A-ZÁÉÍÓÚÑ][\\wÁÉÍÓÚÑáéíóúñ&.'*-]*(?:\\s+[A-ZÁÉÍÓÚÑ0-9][\\wÁÉÍÓÚÑáéíóúñ&.'*-]*){0,3})");

    private Reglas() {}

    static boolean esCodigo(String s) { return COD.matcher(s).find() && DIG.matcher(s).find(); }
    static String tapa(String s) { return s == null ? "" : s.replaceAll("\\+?\\d(?:[\\s().-]?\\d){7,}", "•••"); }

    static final class Mov { String tipo; double monto; String quien = ""; }

    /** Devuelve null si el aviso no es un movimiento de dinero. */
    static Mov dinero(String s) {
        if (s == null || (esCodigo(s) && !s.contains("$"))) return null;
        Matcher m = M1.matcher(s);
        if (!m.find()) { m = M2.matcher(s); if (!m.find()) return null; }
        double n = Double.parseDouble(m.group(1).replace(",", ""));
        if (!(n > 0) || n > 1e8) return null;
        boolean mal = MAL.matcher(s).find(), in = ENTRA.matcher(s).find(), out = SALE.matcher(s).find();
        if (PROMO.matcher(s).find() && !in && !DEVERAS.matcher(s).find()) return null;
        if (!in && !out && !mal) return null;
        Mov r = new Mov(); r.tipo = mal ? "rechazo" : in ? "abono" : "cargo"; r.monto = n;
        Matcher w = QUIEN.matcher(s.substring(m.end()));
        if (w.find()) { String q = tapa(w.group(1)).replaceAll("[.,]$", ""); r.quien = q.length() > 40 ? q.substring(0, 39) + "…" : q; }
        return r;
    }
}
