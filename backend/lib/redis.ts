import { createClient as createRedisClient } from 'redis';

const redisClient = createRedisClient({
  url: process.env.REDIS_URL || 'redis://redis:6379'
});

redisClient.on('error', (err) => console.error('Redis Client Error', err));

// Connect to Redis asynchronously
(async () => {
  await redisClient.connect();
  console.log('⚡ Redis connected successfully');
})();

export default redisClient;