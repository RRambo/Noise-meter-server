package middleware

import (
	"net/http"
	"net/http/httptest"
	"testing"
)

// * Test: No Authorization header
func TestBasicAuthMissingAuthHeader(t *testing.T) {

	req := httptest.NewRequest(http.MethodGet, "/data/0", nil)
	rr := httptest.NewRecorder()

	handler := BasicAuthenticationMiddleware(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// * This should not be called if the Authorization header is missing,
		// * The Authorization header is checked in the middleware before calling the handler and if it is missing the handler should not be called
		t.Error("Handler should not have been called")
	}),
	)
	handler.ServeHTTP(rr, req)

	if rr.Code != http.StatusUnauthorized {
		t.Errorf("Expected status code %d, got %d", http.StatusUnauthorized, rr.Code)
	}

	// * Test if returned error message is correct
	expected := `{"error": "Unauthorized: Missing credentials."}`
	if rr.Body.String() != expected {
		t.Errorf("Expected body %s, got %s", expected, rr.Body.String())
	}
}

// * Test: Invalid Authorization header
func TestBasicAuthMalformedHeader(t *testing.T) {

	req := httptest.NewRequest(http.MethodGet, "/data/0", nil)
	req.Header.Add("Authorization", "INVALID")

	rr := httptest.NewRecorder()
	handler := BasicAuthenticationMiddleware(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// * This should not be called if the Authorization header is missing,
		// * The Authorization header is checked in the middleware before calling the handler and if it is missing the handler should not be called
		t.Error("Handler should not have been called")
	}),
	)
	handler.ServeHTTP(rr, req)

	if rr.Code != http.StatusBadRequest {
		t.Errorf("Expected status code %d, got %d", http.StatusBadRequest, rr.Code)
	}

	// * Test if returned error message is correct
	expected := `{"error": "Malformed or invalid Authorization header. [1]"}`
	if rr.Body.String() != expected {
		t.Errorf("Expected body %s, got %s", expected, rr.Body.String())
	}
}

func TestBasicAuthErrorOnBase64Decoding(t *testing.T) {

	req := httptest.NewRequest(http.MethodGet, "/data/0", nil)
	req.Header.Add("Authorization", "Basic XXX")

	rr := httptest.NewRecorder()
	handler := BasicAuthenticationMiddleware(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// * This should not be called if the Authorization header is missing,
		// * The Authorization header is checked in the middleware before calling the handler and if it is missing the handler should not be called
		t.Error("Handler should not have been called")
	}),
	)
	handler.ServeHTTP(rr, req)

	if rr.Code != http.StatusBadRequest {
		t.Errorf("Expected status code %d, got %d", http.StatusBadRequest, rr.Code)
	}

	// * Test if returned error message is correct
	expected := `{"error": "Malformed or invalid Authorization header. [2]"}`
	if rr.Body.String() != expected {
		t.Errorf("Expected body %s, got %s", expected, rr.Body.String())
	}
}

func TestBasicAuthErrorOnSplitDecodedString(t *testing.T) {

	req := httptest.NewRequest(http.MethodGet, "/data/0", nil)
	req.Header.Add("Authorization", "Basic RWluYXJUZXN0YWE=")

	rr := httptest.NewRecorder()
	handler := BasicAuthenticationMiddleware(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// * This should not be called if the Authorization header is missing,
		// * The Authorization header is checked in the middleware before calling the handler and if it is missing the handler should not be called
		t.Error("Handler should not have been called")
	}),
	)
	handler.ServeHTTP(rr, req)

	if rr.Code != http.StatusBadRequest {
		t.Errorf("Expected status code %d, got %d", http.StatusBadRequest, rr.Code)
	}

	// * Test if returned error message is correct
	expected := `{"error": "Malformed or invalid Authorization header. [3]"}`
	if rr.Body.String() != expected {
		t.Errorf("Expected body %s, got %s", expected, rr.Body.String())
	}
}

func TestBasicAuthInvalidCredentials(t *testing.T) {

	req := httptest.NewRequest(http.MethodGet, "/data/0", nil)
	req.Header.Add("Authorization", "Basic RWluYXI6RWluYXI=")

	rr := httptest.NewRecorder()
	handler := BasicAuthenticationMiddleware(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// * This should not be called if the Authorization header is missing,
		// * The Authorization header is checked in the middleware before calling the handler and if it is missing the handler should not be called
		t.Error("Handler should not have been called")
	}),
	)
	handler.ServeHTTP(rr, req)

	if rr.Code != http.StatusUnauthorized {
		t.Errorf("Expected status code %d, got %d", http.StatusUnauthorized, rr.Code)
	}

	// * Test if returned error message is correct
	expected := `{"error": "Unauthorized: Invalid credentials."}`
	if rr.Body.String() != expected {
		t.Errorf("Expected body %s, got %s", expected, rr.Body.String())
	}

}

// * Test: The login from the environment opens the API, any other does not
func TestBasicAuthLoginFromEnvironment(t *testing.T) {

	t.Setenv(UserVariable, "teacher")
	t.Setenv(PasswordVariable, "blue-bicycle")

	tests := []struct {
		username, password string
		expected           int
	}{
		{"teacher", "blue-bicycle", http.StatusOK},
		{"teacher", "red-bicycle", http.StatusUnauthorized},
		{"parent", "blue-bicycle", http.StatusUnauthorized},
		{"", "", http.StatusUnauthorized},
	}

	handler := BasicAuthenticationMiddleware(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {}))

	for _, test := range tests {
		req := httptest.NewRequest(http.MethodGet, "/data/0", nil)
		req.SetBasicAuth(test.username, test.password)
		rr := httptest.NewRecorder()
		handler.ServeHTTP(rr, req)

		if rr.Code != test.expected {
			t.Errorf("Login as %q with %q: expected status code %d, got %d", test.username, test.password, test.expected, rr.Code)
		}
	}
}

// * Test: Without a configured login the server says so, and nobody gets in, not even with an empty one
func TestBasicAuthWithoutConfiguredLogin(t *testing.T) {

	t.Setenv(UserVariable, "teacher")
	t.Setenv(PasswordVariable, "")

	if err := CheckLogin(); err == nil {
		t.Error("Expected an error about the missing password")
	}
	if validateUser("teacher", "") {
		t.Error("An empty password should not open the API")
	}
}
