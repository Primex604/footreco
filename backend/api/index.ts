import express from 'express';
import cors from 'cors';
import teamRouter from '../routers/teamRouter';
import countriesRouter from '../routers/countriesRouter';
import migraTionRouter from  '../routers/migrationRouter';
import federationsRouter from '../routers/federationsRouter';
import tournamentsRouter from '../routers/tournamentRouter';
import matchRouter from '../routers/matchRouter';

const allowedOrigins = process.env.ALLOWED_ORIGINS || 'http://localhost:4200';

const app = express();

app.use(cors({
  origin: function(origin, callback){
    if (!origin) return callback(null, true)

    if( allowedOrigins.indexOf(origin) !== -1){
      callback(null, true)
    } else {
      callback(new Error('Blocked by CORS policy'))
    }
  }
}));
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Hello World!');
});

app.use('/api/teams', teamRouter);
app.use('/api/countries', countriesRouter);
app.use('/api/federations', federationsRouter);
app.use('/api/tournaments', tournamentsRouter);
app.use('/api/matches', matchRouter);

app.use('/api/migrate', migraTionRouter);

const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0'; 

app.listen(Number(PORT), HOST, () => {
  console.log(`Server is runnning at http://${HOST}:${PORT}`);
});

export default app;