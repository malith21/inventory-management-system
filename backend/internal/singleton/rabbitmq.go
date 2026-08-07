package singleton

import (
	"log"
	"sync"

	amqp "github.com/rabbitmq/amqp091-go"

	"github.com/malith21/inventory-management/internal/config"
)

type RabbitMQClient struct {
	Conn    *amqp.Connection
	Channel *amqp.Channel
}

var (
	rabbitInstance *RabbitMQClient
	rabbitOnce    sync.Once
)

// GetRabbitMQ returns the singleton RabbitMQ client
func GetRabbitMQ() *RabbitMQClient {
	rabbitOnce.Do(func() {
		cfg := config.LoadConfig()

		conn, err := amqp.Dial(cfg.RabbitMQURL)
		if err != nil {
			log.Fatalf("❌ Failed to connect to RabbitMQ: %v", err)
		}

		ch, err := conn.Channel()
		if err != nil {
			log.Fatalf("❌ Failed to open RabbitMQ channel: %v", err)
		}

		// Declare queues
		queues := []string{"inventory.customers", "inventory.products", "inventory.transactions"}
		for _, q := range queues {
			_, err = ch.QueueDeclare(
				q,     // name
				true,  // durable
				false, // auto-delete
				false, // exclusive
				false, // no-wait
				nil,   // args
			)
			if err != nil {
				log.Fatalf("❌ Failed to declare queue %s: %v", q, err)
			}
		}

		rabbitInstance = &RabbitMQClient{
			Conn:    conn,
			Channel: ch,
		}

		log.Println("✅ RabbitMQ connection established")
	})

	return rabbitInstance
}

// Publish sends a message to a queue
func (r *RabbitMQClient) Publish(queueName string, body []byte) error {
	return r.Channel.Publish(
		"",        // exchange
		queueName, // routing key / queue
		false,     // mandatory
		false,     // immediate
		amqp.Publishing{
			ContentType:  "application/json",
			Body:         body,
			DeliveryMode: amqp.Persistent,
		},
	)
}

// Close closes the RabbitMQ connection
func (r *RabbitMQClient) Close() {
	if r.Channel != nil {
		r.Channel.Close()
	}
	if r.Conn != nil {
		r.Conn.Close()
	}
}
