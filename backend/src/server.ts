import { createApp } from "./presentation/controllers/app";

const app = createApp();
const port = Number(process.env.PORT ?? 3000);

app.listen(port, "0.0.0.0", () => {
  console.log(`Aplicacion ejecutandose exitosamente en http://localhost:${port}`)
});
