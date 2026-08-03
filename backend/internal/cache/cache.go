package cache

import (
    "encoding/json"
    "time"

    "github.com/malith21/inventory-management/internal/singleton"
)

type CacheService struct {
    redis *singleton.RedisClient
}

func NewCacheService() *CacheService {
    return &CacheService{
        redis: singleton.GetRedis(),
    }
}

// Cache keys
const (
    CacheKeyProducts    = "products:all"
    CacheKeyProduct     = "product:%d"
    CacheKeyCustomers   = "customers:all"
    CacheKeyCustomer    = "customer:%d"
    CacheKeyDashboard   = "dashboard:stats"
    CacheKeyStock       = "stock:%d"
    CacheKeyTransaction = "transactions:all"
    CacheKeyUserSession = "session:%s"
)

// Set cache with default expiration (5 minutes)
func (c *CacheService) Set(key string, value interface{}) error {
    return c.redis.Set(key, value, 5*time.Minute)
}

// Set cache with custom expiration
func (c *CacheService) SetWithExpiry(key string, value interface{}, expiry time.Duration) error {
    return c.redis.Set(key, value, expiry)
}

// Get cache
func (c *CacheService) Get(key string) (string, error) {
    return c.redis.Get(key)
}

// Delete cache
func (c *CacheService) Delete(key string) error {
    return c.redis.Delete(key)
}

// Exists check
func (c *CacheService) Exists(key string) (bool, error) {
    return c.redis.Exists(key)
}

// Set JSON data
func (c *CacheService) SetJSON(key string, data interface{}) error {
    jsonData, err := json.Marshal(data)
    if err != nil {
        return err
    }
    return c.redis.Set(key, jsonData, 5*time.Minute)
}

// Get JSON data as string
func (c *CacheService) GetJSON(key string) (string, error) {
    return c.redis.GetJSON(key)
}

// Invalidate cache by pattern
func (c *CacheService) InvalidatePattern(pattern string) error {
    keys, err := c.redis.Client.Keys(c.redis.Ctx, pattern).Result()
    if err != nil {
        return err
    }

    for _, key := range keys {
        if err := c.redis.Delete(key); err != nil {
            return err
        }
    }

    return nil
}

// Clear all caches
func (c *CacheService) ClearAll() error {
    return c.redis.Client.FlushAll(c.redis.Ctx).Err()
}