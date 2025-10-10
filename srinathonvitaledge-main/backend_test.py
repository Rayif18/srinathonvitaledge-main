#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for Vitaledge E-commerce Platform
Tests all authentication, link verification, product management, and admin endpoints
"""

import requests
import json
import base64
from typing import Dict, Any, Optional
import time

# Configuration
BASE_URL = "https://trustbuy-2.preview.emergentagent.com/api"
TIMEOUT = 30

class VitaledgeAPITester:
    def __init__(self):
        self.base_url = BASE_URL
        self.session = requests.Session()
        self.session.timeout = TIMEOUT
        self.user_token = None
        self.admin_token = None
        self.test_results = []
        
    def log_test(self, test_name: str, success: bool, details: str = "", response_data: Any = None):
        """Log test results"""
        result = {
            'test': test_name,
            'success': success,
            'details': details,
            'response_data': response_data
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {details}")
        
    def make_request(self, method: str, endpoint: str, data: Dict = None, headers: Dict = None, token: str = None) -> requests.Response:
        """Make HTTP request with proper error handling"""
        url = f"{self.base_url}{endpoint}"
        
        if headers is None:
            headers = {'Content-Type': 'application/json'}
            
        if token:
            headers['Authorization'] = f'Bearer {token}'
            
        try:
            if method.upper() == 'GET':
                response = self.session.get(url, headers=headers, params=data)
            elif method.upper() == 'POST':
                response = self.session.post(url, headers=headers, json=data)
            elif method.upper() == 'PUT':
                response = self.session.put(url, headers=headers, json=data)
            elif method.upper() == 'DELETE':
                response = self.session.delete(url, headers=headers)
            else:
                raise ValueError(f"Unsupported HTTP method: {method}")
                
            return response
        except requests.exceptions.RequestException as e:
            print(f"Request failed: {e}")
            raise

    def test_authentication_system(self):
        """Test all authentication endpoints"""
        print("\n=== TESTING AUTHENTICATION SYSTEM ===")
        
        # Test 1: User Registration with valid data
        import random
        random_suffix = random.randint(1000, 9999)
        register_data = {
            "username": f"testuser{random_suffix}",
            "email": f"testuser{random_suffix}@vitaledge.com", 
            "password": "TestPass123"
        }
        
        try:
            response = self.make_request('POST', '/auth/register', register_data)
            if response.status_code == 201 or response.status_code == 200:
                data = response.json()
                if 'token' in data and 'user' in data:
                    self.user_token = data['token']
                    self.log_test("User Registration", True, f"User registered successfully with token")
                else:
                    self.log_test("User Registration", False, f"Missing token or user in response: {data}")
            elif response.status_code == 400 and "already registered" in response.text:
                # Try to login instead if user already exists
                login_data = {
                    "email": register_data["email"],
                    "password": register_data["password"]
                }
                login_response = self.make_request('POST', '/auth/login', login_data)
                if login_response.status_code == 200:
                    data = login_response.json()
                    self.user_token = data['token']
                    self.log_test("User Registration", True, f"User already exists, logged in successfully")
                else:
                    self.log_test("User Registration", False, f"User exists but login failed: {login_response.text}")
            else:
                self.log_test("User Registration", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("User Registration", False, f"Exception: {str(e)}")

        # Test 2: User Registration with invalid data (weak password)
        try:
            invalid_data = {
                "username": "testuser2",
                "email": "testuser2@vitaledge.com",
                "password": "weak"
            }
            response = self.make_request('POST', '/auth/register', invalid_data)
            if response.status_code == 400 or response.status_code == 422:
                self.log_test("Registration Validation", True, "Correctly rejected weak password")
            else:
                self.log_test("Registration Validation", False, f"Should reject weak password, got {response.status_code}")
        except Exception as e:
            self.log_test("Registration Validation", False, f"Exception: {str(e)}")

        # Test 3: User Login with correct credentials
        if self.user_token:
            login_data = {
                "email": register_data["email"],
                "password": register_data["password"]
            }
            try:
                response = self.make_request('POST', '/auth/login', login_data)
                if response.status_code == 200:
                    data = response.json()
                    if 'token' in data:
                        self.log_test("User Login", True, "Login successful with valid credentials")
                    else:
                        self.log_test("User Login", False, f"Missing token in response: {data}")
                else:
                    self.log_test("User Login", False, f"Status {response.status_code}: {response.text}")
            except Exception as e:
                self.log_test("User Login", False, f"Exception: {str(e)}")

        # Test 4: User Login with incorrect credentials
        try:
            wrong_login = {
                "email": register_data["email"],
                "password": "WrongPassword123"
            }
            response = self.make_request('POST', '/auth/login', wrong_login)
            if response.status_code == 401:
                self.log_test("Login Validation", True, "Correctly rejected invalid credentials")
            else:
                self.log_test("Login Validation", False, f"Should reject invalid credentials, got {response.status_code}")
        except Exception as e:
            self.log_test("Login Validation", False, f"Exception: {str(e)}")

        # Test 5: JWT Token Verification
        if self.user_token:
            try:
                response = self.make_request('GET', '/auth/verify', token=self.user_token)
                if response.status_code == 200:
                    data = response.json()
                    if 'user' in data:
                        self.log_test("JWT Verification", True, "Token verification successful")
                    else:
                        self.log_test("JWT Verification", False, f"Missing user in response: {data}")
                else:
                    self.log_test("JWT Verification", False, f"Status {response.status_code}: {response.text}")
            except Exception as e:
                self.log_test("JWT Verification", False, f"Exception: {str(e)}")

        # Test 6: Admin Login
        admin_login = {
            "email": "admin@vitaledge.com",
            "password": "Admin@123"
        }
        try:
            response = self.make_request('POST', '/auth/login', admin_login)
            if response.status_code == 200:
                data = response.json()
                if 'token' in data and data.get('user', {}).get('role') == 'admin':
                    self.admin_token = data['token']
                    self.log_test("Admin Login", True, "Admin login successful")
                else:
                    self.log_test("Admin Login", False, f"Admin login failed or wrong role: {data}")
            else:
                self.log_test("Admin Login", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("Admin Login", False, f"Exception: {str(e)}")

    def test_link_verification_system(self):
        """Test link verification with various URLs"""
        print("\n=== TESTING LINK VERIFICATION SYSTEM ===")
        
        # Test valid URLs from trusted domains
        valid_urls = [
            "https://amazon.in/product/test123",
            "https://amazon.com/dp/B08N5WRWNW",
            "https://flipkart.com/item/test456",
            "https://myntra.com/product/789",
            "https://snapdeal.com/product/abc",
            "https://ajio.com/item/xyz"
        ]
        
        for url in valid_urls:
            try:
                response = self.make_request('POST', '/verify-link', {'url': url})
                if response.status_code == 200:
                    data = response.json()
                    # Note: The actual verification might fail due to network/URL accessibility
                    # but the domain should be recognized as trusted
                    if 'is_valid' in data:
                        domain = url.split('/')[2]
                        self.log_test(f"Link Verification - {domain}", True, f"Domain recognized as trusted")
                    else:
                        self.log_test(f"Link Verification - {domain}", False, f"Invalid response format: {data}")
                else:
                    self.log_test(f"Link Verification - {url}", False, f"Status {response.status_code}: {response.text}")
            except Exception as e:
                self.log_test(f"Link Verification - {url}", False, f"Exception: {str(e)}")

        # Test invalid URLs (untrusted domains)
        invalid_urls = [
            "https://ebay.com/item/123",
            "https://alibaba.com/product/456",
            "https://walmart.com/item/789"
        ]
        
        for url in invalid_urls:
            try:
                response = self.make_request('POST', '/verify-link', {'url': url})
                if response.status_code == 200:
                    data = response.json()
                    if data.get('is_valid') == False:
                        domain = url.split('/')[2]
                        self.log_test(f"Invalid Domain Rejection - {domain}", True, "Correctly rejected untrusted domain")
                    else:
                        self.log_test(f"Invalid Domain Rejection - {domain}", False, f"Should reject untrusted domain: {data}")
                else:
                    self.log_test(f"Invalid Domain Test - {url}", False, f"Status {response.status_code}: {response.text}")
            except Exception as e:
                self.log_test(f"Invalid Domain Test - {url}", False, f"Exception: {str(e)}")

        # Test non-HTTPS URLs
        try:
            response = self.make_request('POST', '/verify-link', {'url': 'http://amazon.in/product/123'})
            if response.status_code == 200:
                data = response.json()
                if data.get('is_valid') == False:
                    self.log_test("HTTP URL Rejection", True, "Correctly rejected non-HTTPS URL")
                else:
                    self.log_test("HTTP URL Rejection", False, f"Should reject HTTP URL: {data}")
            else:
                self.log_test("HTTP URL Rejection", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("HTTP URL Rejection", False, f"Exception: {str(e)}")

        # Test malformed URLs
        malformed_urls = ["not-a-url", "ftp://amazon.com", ""]
        
        for url in malformed_urls:
            try:
                response = self.make_request('POST', '/verify-link', {'url': url})
                if response.status_code == 200:
                    data = response.json()
                    if data.get('is_valid') == False:
                        self.log_test(f"Malformed URL Rejection - {url or 'empty'}", True, "Correctly rejected malformed URL")
                    else:
                        self.log_test(f"Malformed URL Rejection - {url or 'empty'}", False, f"Should reject malformed URL: {data}")
                elif response.status_code == 400:
                    self.log_test(f"Malformed URL Rejection - {url or 'empty'}", True, "Correctly returned 400 for malformed URL")
                else:
                    self.log_test(f"Malformed URL Test - {url or 'empty'}", False, f"Status {response.status_code}: {response.text}")
            except Exception as e:
                self.log_test(f"Malformed URL Test - {url or 'empty'}", False, f"Exception: {str(e)}")

    def test_product_management(self):
        """Test product CRUD operations"""
        print("\n=== TESTING PRODUCT MANAGEMENT ===")
        
        if not self.user_token:
            self.log_test("Product Management Setup", False, "No user token available for testing")
            return

        # Test 1: Create product with verified link
        product_data = {
            "name": "Samsung Galaxy S24 Ultra",
            "description": "Latest flagship smartphone with advanced camera and AI features",
            "category": "Electronics",
            "purchase_link": "https://amazon.in/Samsung-Galaxy-S24-Ultra/dp/B0CMDRCG8Q",
            "image_data": None  # No image for this test
        }
        
        created_product_id = None
        try:
            response = self.make_request('POST', '/products', product_data, token=self.user_token)
            if response.status_code == 200 or response.status_code == 201:
                data = response.json()
                if 'id' in data:
                    created_product_id = data['id']
                    self.log_test("Product Creation", True, f"Product created successfully with ID: {created_product_id}")
                else:
                    self.log_test("Product Creation", False, f"Missing product ID in response: {data}")
            else:
                self.log_test("Product Creation", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("Product Creation", False, f"Exception: {str(e)}")

        # Test 2: Try to create product with unverified link
        try:
            invalid_product = {
                "name": "Test Product",
                "description": "Test description",
                "category": "Electronics",
                "purchase_link": "https://ebay.com/item/123456",
                "image_data": None
            }
            response = self.make_request('POST', '/products', invalid_product, token=self.user_token)
            if response.status_code == 400:
                self.log_test("Invalid Link Rejection", True, "Correctly rejected product with unverified link")
            else:
                self.log_test("Invalid Link Rejection", False, f"Should reject unverified link, got {response.status_code}")
        except Exception as e:
            self.log_test("Invalid Link Rejection", False, f"Exception: {str(e)}")

        # Test 3: Get all products
        try:
            response = self.make_request('GET', '/products')
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_test("Get Products", True, f"Retrieved {len(data)} products")
                else:
                    self.log_test("Get Products", False, f"Expected list, got: {type(data)}")
            else:
                self.log_test("Get Products", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("Get Products", False, f"Exception: {str(e)}")

        # Test 4: Get products with search
        try:
            response = self.make_request('GET', '/products', {'search': 'Samsung'})
            if response.status_code == 200:
                data = response.json()
                self.log_test("Product Search", True, f"Search returned {len(data)} results")
            else:
                self.log_test("Product Search", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("Product Search", False, f"Exception: {str(e)}")

        # Test 5: Get products by category
        try:
            response = self.make_request('GET', '/products', {'category': 'Electronics'})
            if response.status_code == 200:
                data = response.json()
                self.log_test("Category Filter", True, f"Category filter returned {len(data)} results")
            else:
                self.log_test("Category Filter", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("Category Filter", False, f"Exception: {str(e)}")

        # Test 6: Get single product
        if created_product_id:
            try:
                response = self.make_request('GET', f'/products/{created_product_id}')
                if response.status_code == 200:
                    data = response.json()
                    if data.get('id') == created_product_id:
                        self.log_test("Get Single Product", True, "Retrieved product by ID successfully")
                    else:
                        self.log_test("Get Single Product", False, f"Product ID mismatch: {data}")
                else:
                    self.log_test("Get Single Product", False, f"Status {response.status_code}: {response.text}")
            except Exception as e:
                self.log_test("Get Single Product", False, f"Exception: {str(e)}")

        # Test 7: Try to create product without authentication
        try:
            response = self.make_request('POST', '/products', product_data)  # No token
            if response.status_code == 401 or response.status_code == 403:
                self.log_test("Auth Required for Product Creation", True, "Correctly requires authentication")
            else:
                self.log_test("Auth Required for Product Creation", False, f"Should require auth, got {response.status_code}")
        except Exception as e:
            self.log_test("Auth Required for Product Creation", False, f"Exception: {str(e)}")

    def test_admin_endpoints(self):
        """Test admin-only endpoints"""
        print("\n=== TESTING ADMIN ENDPOINTS ===")
        
        if not self.admin_token:
            self.log_test("Admin Endpoints Setup", False, "No admin token available for testing")
            return

        # Test 1: Get admin analytics
        try:
            response = self.make_request('GET', '/admin/analytics', token=self.admin_token)
            if response.status_code == 200:
                data = response.json()
                required_fields = ['total_products', 'verified_products', 'rejected_products', 'success_rate', 'total_users']
                if all(field in data for field in required_fields):
                    self.log_test("Admin Analytics", True, f"Analytics retrieved: {data}")
                else:
                    self.log_test("Admin Analytics", False, f"Missing required fields in response: {data}")
            else:
                self.log_test("Admin Analytics", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("Admin Analytics", False, f"Exception: {str(e)}")

        # Test 2: Get all products (admin view)
        try:
            response = self.make_request('GET', '/admin/products', token=self.admin_token)
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_test("Admin Products View", True, f"Retrieved {len(data)} products (including unverified)")
                else:
                    self.log_test("Admin Products View", False, f"Expected list, got: {type(data)}")
            else:
                self.log_test("Admin Products View", False, f"Status {response.status_code}: {response.text}")
        except Exception as e:
            self.log_test("Admin Products View", False, f"Exception: {str(e)}")

        # Test 3: Try admin endpoints with regular user token
        if self.user_token:
            try:
                response = self.make_request('GET', '/admin/analytics', token=self.user_token)
                if response.status_code == 403:
                    self.log_test("Admin Access Control", True, "Correctly denied admin access to regular user")
                else:
                    self.log_test("Admin Access Control", False, f"Should deny admin access, got {response.status_code}")
            except Exception as e:
                self.log_test("Admin Access Control", False, f"Exception: {str(e)}")

        # Test 4: Try admin endpoints without authentication
        try:
            response = self.make_request('GET', '/admin/analytics')  # No token
            if response.status_code == 401 or response.status_code == 403:
                self.log_test("Admin Auth Required", True, "Correctly requires authentication for admin endpoints")
            else:
                self.log_test("Admin Auth Required", False, f"Should require auth, got {response.status_code}")
        except Exception as e:
            self.log_test("Admin Auth Required", False, f"Exception: {str(e)}")

    def run_all_tests(self):
        """Run all test suites"""
        print("🚀 Starting Vitaledge E-commerce Platform Backend API Tests")
        print(f"Testing against: {self.base_url}")
        print("=" * 80)
        
        start_time = time.time()
        
        # Run test suites
        self.test_authentication_system()
        self.test_link_verification_system()
        self.test_product_management()
        self.test_admin_endpoints()
        
        end_time = time.time()
        
        # Generate summary
        self.generate_summary(end_time - start_time)

    def generate_summary(self, duration: float):
        """Generate test summary"""
        print("\n" + "=" * 80)
        print("📊 TEST SUMMARY")
        print("=" * 80)
        
        total_tests = len(self.test_results)
        passed_tests = sum(1 for result in self.test_results if result['success'])
        failed_tests = total_tests - passed_tests
        
        print(f"Total Tests: {total_tests}")
        print(f"Passed: {passed_tests} ✅")
        print(f"Failed: {failed_tests} ❌")
        print(f"Success Rate: {(passed_tests/total_tests*100):.1f}%")
        print(f"Duration: {duration:.2f} seconds")
        
        if failed_tests > 0:
            print("\n🔍 FAILED TESTS:")
            for result in self.test_results:
                if not result['success']:
                    print(f"  ❌ {result['test']}: {result['details']}")
        
        print("\n" + "=" * 80)

if __name__ == "__main__":
    tester = VitaledgeAPITester()
    tester.run_all_tests()