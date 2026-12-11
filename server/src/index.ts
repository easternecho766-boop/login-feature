import { createApp } from './app.js';
import { config } from './config.js';

createApp().listen(config.port, () => {
  console.log(`Login feature running on http://localhost:${config.port}`);
  console.log(`Idle timeout: ${config.idleTimeoutMinutes} min, Remember me: ${config.rememberMeDays} days`);
});
