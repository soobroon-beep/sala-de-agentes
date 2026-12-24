package app.zelda.movil;
/** Imprime lo que entiende el celular de cada texto; tests/zelda-conectores.test.js lo compara con el servidor. */
public final class Prueba { public static void main(String[] a) { for (String s : a) { Reglas.Mov m = Reglas.dinero(s); System.out.println(Reglas.esCodigo(s) + "|" + (m == null ? "null" : m.tipo + "|" + m.monto + "|" + m.quien)); } } }
