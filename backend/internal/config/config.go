package config

import (
    "log"
    "os"

    "github.com/joho/godotenv"
)

type Config struct {
    // Database Config
    DBHost     string
    DBPort     string
    DBUser     string
    DBPassword string
    DBName     string
    ServerPort string

    // Redis Config
    RedisHost     string
    RedisPort     string
    RedisPassword string
    RedisDB       int

    // RabbitMQ Config
    RabbitMQURL string
}

func LoadConfig() *Config {
    err := godotenv.Load()
    if err != nil {
        log.Println("Warning: .env file not found")
    }

    return &Config{
        // Database
        DBHost:     getEnv("DB_HOST", "localhost"),
        DBPort:     getEnv("DB_PORT", "5432"),
        DBUser:     getEnv("DB_USER", "postgres"),
        DBPassword: getEnv("DB_PASSWORD", "admin123"),
        DBName:     getEnv("DB_NAME", "inventory_db"),
        ServerPort: getEnv("SERVER_PORT", "8080"),

        // Redis
        RedisHost:     getEnv("REDIS_HOST", "localhost"),
        RedisPort:     getEnv("REDIS_PORT", "6379"),
        RedisPassword: getEnv("REDIS_PASSWORD", ""),
        RedisDB:       0,

        // RabbitMQ
        RabbitMQURL: getEnv("RABBITMQ_URL", "amqp://guest:guest@localhost:5672/"),
    }
}

func getEnv(key, defaultValue string) string {
    if value := os.Getenv(key); value != "" {
        return value
    }
    return defaultValue
}