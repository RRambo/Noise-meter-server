package middleware

import (
	"crypto/subtle"
	"encoding/base64"
	"fmt"
	"net/http"
	"os"
	"strings"
)

func BasicAuthenticationMiddleware(next http.Handler) http.Handler {

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {

		// * If type is Option return
		if r.Method == http.MethodOptions {
			next.ServeHTTP(w, r)
			return
		}

		authHeader := r.Header.Get("Authorization")

		if authHeader == "" {
			w.WriteHeader(http.StatusUnauthorized)
			w.Write([]byte(`{"error": "Unauthorized: Missing credentials."}`))
			return
		}

		// * Split the Authorization header to get the 'Basic' part and the encoded credentials part
		headerParts := strings.Split(authHeader, " ")
		if len(headerParts) != 2 || headerParts[0] != "Basic" {
			w.WriteHeader(http.StatusBadRequest)
			w.Write([]byte(`{"error": "Malformed or invalid Authorization header. [1]"}`))
			return
		}

		// * Decode the credentials part of the header
		decoded, err := base64.StdEncoding.DecodeString(headerParts[1])
		if err != nil {
			w.WriteHeader(http.StatusBadRequest)
			w.Write([]byte(`{"error": "Malformed or invalid Authorization header. [2]"}`))
			return
		}

		// * Split the decoded credentials to get the username and password
		credentials := strings.SplitN(string(decoded), ":", 2)
		if len(credentials) != 2 {
			w.WriteHeader(http.StatusBadRequest)
			w.Write([]byte(`{"error": "Malformed or invalid Authorization header. [3]"}`))
			return
		}

		username, password := credentials[0], credentials[1]

		if !validateUser(username, password) {
			w.WriteHeader(http.StatusUnauthorized)
			w.Write([]byte(`{"error": "Unauthorized: Invalid credentials."}`))
			return
		}

		// Call the next handler in the chain
		next.ServeHTTP(w, r)
	})
}

// Environment variables that hold the login of the API
const (
	UserVariable     = "NOISE_METER_USER"
	PasswordVariable = "NOISE_METER_PASSWORD"
)

// CheckLogin returns an error if the server is started without a login
func CheckLogin() error {
	for _, name := range []string{UserVariable, PasswordVariable} {
		if os.Getenv(name) == "" {
			return fmt.Errorf("the environment variable %s is not set", name)
		}
	}
	return nil
}

func validateUser(username, password string) bool {
	if CheckLogin() != nil {
		return false
	}

	// * Both are always compared, in constant time, so the answer gives nothing away about either
	sameUser := subtle.ConstantTimeCompare([]byte(username), []byte(os.Getenv(UserVariable)))
	samePassword := subtle.ConstantTimeCompare([]byte(password), []byte(os.Getenv(PasswordVariable)))
	return sameUser&samePassword == 1
}
