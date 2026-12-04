# Extractos literales de la conversación

Este archivo conserva los prompts y extractos relevantes tal como se plantearon, para que la carpeta `ia/` sea autocontenida. Las versiones estructuradas están en `01-brief.md` y `02-evolucion.md`; los planes están en `planes/`.

---

## 1. Diagnóstico inicial

> Revisa el repo actual, en el pdf hay una prueba que se ve sencilla pero exigen hacerla con tecnologias especificas y con buenas practicas, hechale un ojo y podriamos comenzar con lo basico que seria el back o acepto recomendaciones, debemos seguir las indicaciones como las tecnologias y las desiciones que tomamos para finalizarlo

## 2. Decisiones de datos, auth y entorno

> Vamos como indicas, la carga del csv debe quedar completa, podriamos usar un estado para filtrar solo los registros correctos y si es posible los upc que estan con menos de 12 llenarlos con 0 a la izquierda, confirma si la carga la recomiendan con un endpoint inicial, ten en cuenta usar patrones de diseño y una arquitectura facil de entender en lo posible sin duplicar codigo antes de todo explica por que el auth es raro e inseguro como lo piden de forma corta y sencilla, aun no tires codigo, confirma si tienes acceso a la cuenta de github de lodeharri y si este modelo es el que viene con opencode y no el de alegra, no dejes ningun registro solo explica por ahora

## 3. Arranque e infraestructura

> Crea una carpeta nueva en esta ruta que es en la que vamos a iniciar todo, en esta puedes añadir el docker compose y podriamos incluir levantar el back y el front tambien con dokcer de forma sencilla para agilizar la revision, cada desicion importante la mencionas aca y la explicas al igual que las malas practicas que exige el documento y como se solucionarian, haz los commits estrategicos sin exagerar, revisa si puedes crear el repo obligatorio en github de lodeharri para seguir las recomendaciones de la prueba

## 4. Paginación, filtros, modal y componentes atómicos

> Vamos a hacer algunos cambios, primero agrega paginacion para que traiga los productos de a 30, crea filtros por categoria y subcategoria, cuando se da click a eliminar un producto, que muestre un modal mas bonito y acorde a la tematica de la pagina no solo un alert feo nativo de javascript. Tambien en el front modifica para que los componentes sean atomicos, me refiero a que crea un boton y el mismo se usa en donde se necesite para estandarizar el diseño al igual que las tablas o titulos, lo que veas como buen desarrollador que se pueda mejorar. Explica de forma sencilla y corta si es idempotente la alimentacion de la BD con el csv, si se corre varias veces este no se duplica. que arquitectura se uso tanto en el back como en el front y por que y graficala de forma sencilla explicando brevemente que hace cada carpeta. Cuales son las malas practicas que se implementaron y como se podrian mejorar

## 5. Dudas de JWT, borrado por GET y estabilidad de la tabla

> Dudas, como se deberia manejar el jwt si no es con el front? me refiero a que debe vivir en el back pero el front lo debe enviar de alguna froma por el header, de donde lo sacaria el front? en donde piden que eel borrado sea por GET? mejoremos un poco la tabla que presenta los productos ya que cambia de tamaño segun el filtro de categoria quizas por el largo del nombre del producto como muestro en el adjunto

## 6. Filtros con botón explícito y sin parpadeo

> Veo que los filtros de categoria y subcategoria hacen peticiones, esto puede consumir bastante si se quiere filtrar por subcategoria, pero comprendo que primero se debe elejir la categoria, para esto propongo implementar un boton que diga filtrar para que el usuario seleccione categoria o categoria y subcategoria y solo se consulte cuando se da click en filtrar, ademas cuando se filtra la pagina completa se recarga y se ve feo el parpadeo

## 7. Documentación del porqué

> Perfecto, quedo documentado lo realizado y por que? como por ejemplo, se implemento la paginacion por si en algun momento se llena de datos no traiga todo de una consulta y pegue el sistema, o los filtros para evitar llamados innecesarios a los endpoints etc

## 8. Entrega y prompts

> Perfecto, haz commit de lo que se hizo y subelo al repo en lodeharri

> No era necesario añadir los promps que discutimos?
