import { app } from '../../mock-server/server.js';

// Keep the test records independent from a user's development server.
app.listen(4401, '127.0.0.1', error => {
  if (error) throw error;
});
