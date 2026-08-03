package singleton

import (
    "context"
    "log"
    "sync"
    "time"

    "github.com/go-redis/redis/v8"

    "github.com/malith21/inventory-management/internal/config"
)

type RedisClient struct {
    Client *redis.Client
    Ctx    context.Context
}

var (
    redisInstance *RedisClient
    redisOnce     sync.Once
)

// GetRedis returns the singleton Redis client instance
func GetRedis() *RedisClient {
    redisOnce.Do(func() {
        cfg := config.LoadConfig()

        client := redis.NewClient(&redis.Options{
            Addr:     cfg.RedisHost + ":" + cfg.RedisPort,
            Password: cfg.RedisPassword,
            DB:       cfg.RedisDB,
        })

        ctx := context.Background()

        // Test connection
        _, err := client.Ping(ctx).Result()
        if err != nil {
            log.Fatal("Failed to connect to Redis:", err)
        }

        redisInstance = &RedisClient{
            Client: client,
            Ctx:    ctx,
        }

        log.Println("Redis connection established successfully")
    })

    return redisInstance
}

// Set stores a value in Redis with expiration
func (r *RedisClient) Set(key string, value interface{}, expiration time.Duration) error {
    return r.Client.Set(r.Ctx, key, value, expiration).Err()
}

// Get retrieves a value from Redis
func (r *RedisClient) Get(key string) (string, error) {
    return r.Client.Get(r.Ctx, key).Result()
}

// Delete removes a key from Redis
func (r *RedisClient) Delete(key string) error {
    return r.Client.Del(r.Ctx, key).Err()
}

// Exists checks if a key exists in Redis
func (r *RedisClient) Exists(key string) (bool, error) {
    result, err := r.Client.Exists(r.Ctx, key).Result()
    return result > 0, err
}

// SetJSON stores JSON data in Redis
func (r *RedisClient) SetJSON(key string, data interface{}, expiration time.Duration) error {
    return r.Client.Set(r.Ctx, key, data, expiration).Err()
}

// GetJSON retrieves and unmarshals JSON from Redis
func (r *RedisClient) GetJSON(key string) (string, error) {
    return r.Client.Get(r.Ctx, key).Result()
}