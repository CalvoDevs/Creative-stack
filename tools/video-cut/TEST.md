# Pruebas de video-cut

Con el entorno virtual activo, ejecuta desde el directorio de la herramienta:

```sh
TMPDIR=/var/tmp python -B -m pytest -p no:cacheprovider tests
```

Las pruebas ejecutan el CLI en procesos separados. Generan clips sintéticos con FFmpeg y sustituyen SSH y WhisperX por programas locales. Las pruebas de nombres literales y de destino verificado usan rsync real con un adaptador local; las demás sustituyen rsync. No se conectan al worker ni descargan modelos. Los temporales se eliminan al terminar.

- Comprueban el SHA-256 y los permisos del original en la ingesta local y remota, y que no se sobrescriba una copia previa.
- Verifican que se respete la configuración de FFmpeg y ffprobe, que la identidad se compruebe en ambos extremos y que se rechace una configuración inválida sin crear trabajos.
- Recorren la transcripción, la propuesta, la vista previa, la restauración y el render. Un corte inválido no consume una revisión y una fuente o revisión modificada invalida la aprobación.
- Si el worker no responde, `transcribe` termina con error y se puede repetir cuando vuelva; el render de una revisión aprobada puede hacerse en el equipo local. Un rechazo de identidad no permite ese respaldo.
- Revisan los paquetes de audio y vídeo en los empalmes de una exportación de cuatro segundos y abren el OTIO con OpenTimelineIO para verificar las pistas y los rangos del original. No prueban la importación en Kdenlive.
