package app.zelda.oidos;

import android.app.job.JobParameters;
import android.app.job.JobService;

/** Cada 6 h da señal de vida y manda lo que se haya quedado en la fila. Si deja de llegar, Lupe te lo dice en la sala. */
public final class Latido extends JobService {
    @Override public boolean onStartJob(JobParameters p) { Envio.HILO.execute(() -> jobFinished(p, !Envio.manda(getApplicationContext()))); return true; }
    @Override public boolean onStopJob(JobParameters p) { return true; }
}
