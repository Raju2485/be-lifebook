// Sign In
/**
 * @swagger
 * /api/v1/signin:
 *   post:
 *     summary: Sign in
 *     tags:
 *       - Common
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 example: bheema@mailinator.com
 *               password:
 *                 type: string
 *                 example: password123
 *     responses:
 *       200:
 *         description: Signed in successfully!
 */

// Sign Up
/**
 * @swagger
 * /api/v1/signup:
 *   post:
 *     summary: Create a new user account
 *     description: Register a new user with email, password, and personal information
 *     tags:
 *       - Common
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - handle
 *               - password
 *               - name
 *               - mobileNumber
 *               - countryCode
 *               - dob
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: bheema@mailinator.com
 *                 description: "User's email address (must be unique)"
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 6
 *                 example: password123
 *                 description: "User's password (minimum 6 characters)"
 *               handle:
 *                 type: string
 *                 example: '@bheema'
 *                 description: "User's handle (must be unique)"
 *               name:
 *                 type: string
 *                 example: Bheemaraju
 *                 description: User's first name
 *               middleName:
 *                 type: string
 *                 nullable: true
 *                 example:
 *                 description: "User's middle name (optional)"
 *               surName:
 *                 type: string
 *                 nullable: true
 *                 example: Bojja
 *                 description: "User's surname (optional)"
 *               mobileNumber:
 *                 type: integer
 *                 example: 8330955007
 *                 description: "User's mobile number (must be a positive number)"
 *               countryCode:
 *                 type: string
 *                 pattern: '^\+?[1-9]\d{0,3}$'
 *                 example: '+91'
 *                 description: "Country code for mobile number (format: +XX or XX)"
 *               dob:
 *                 type: string
 *                 format: date
 *                 example: '1990-01-15'
 *                 description: "Date of birth (must be in the past, format: YYYY-MM-DD)"
 *               tob:
 *                 type: string
 *                 format: time
 *                 nullable: true
 *                 example: '14:30:00'
 *                 description: "Time of birth (optional, format: HH:MM or HH:MM:SS)"
 *               GendersM_Id:
 *                 type: integer
 *                 nullable: true
 *                 example: 1
 *                 description: "Method: GET, API: '/get-genders'"
 *     responses:
 *       200:
 *         description: Signed up successfully!
 */

// Refresh Token
/**
 * @swagger
 * /api/v1/refresh-token:
 *   post:
 *     summary: "Re generate an access token"
 *     tags:
 *       - Common
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - refreshToken
 *             properties:
 *               refreshToken:
 *                 type: string
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Sign Out
/**
 * @swagger
 * /api/v1/signout:
 *   post:
 *     summary: "Signout"
 *     tags:
 *       - Common
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Change Password
/**
 * @swagger
 * /api/v1/change-password:
 *   post:
 *     summary: "Change Password"
 *     tags:
 *       - Common
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - oldPassword
 *               - newPassword
 *             properties:
 *               oldPassword:
 *                 type: string
 *               newPassword:
 *                 type: string
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Send Password Reset Link
/**
 * @swagger
 * /api/v1/send-password-reset-link:
 *   post:
 *     summary: "Send Password Reset Link"
 *     tags:
 *       - Common
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Reset password
/**
 * @swagger
 * /api/v1/reset-password:
 *   post:
 *     summary: "Reset Password"
 *     tags:
 *       - Common
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - hash
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *               hash:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Create Organization
/**
 * @swagger
 * /api/v1/create-organization:
 *   post:
 *     summary: "Create Organization"
 *     tags:
 *       - Common
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - TypesM_Id
 *             properties:
 *               name:
 *                 type: string
 *               TypesM_Id:
 *                 type: integer 
 *                 example: 1 
 *                 description: 'method: GET, API:/api/v1/get-types'
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Get Organizations
/**
 * @swagger
 * /api/v1/get-organizations:
 *   get:
 *     summary: "get organizations"
 *     tags:
 *       - Common
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *          type: string
 *       - in: query
 *         name: id
 *         schema:
 *          type: integer
 *       - in: query
 *         name: page
 *         schema:
 *          type: integer
 *         example: 1
 *       - in: query
 *         name: perPage
 *         schema:
 *          type: integer
 *         example: 10
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Get Journal entries
/**
 * @swagger
 * /api/v1/get-journal-entries:
 *   get:
 *     summary: "Get journal"
 *     tags:
 *       - Book Keeper
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: OrgId
 *         required: true
 *         schema:
 *           type: integer
 *         description: The ID of the organization
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: perPage
 *         schema:
 *           type: integer
 *       - in: query
 *         name: fromDate
 *         schema:
 *           type: string
 *           format: date
 *           example: 2026-1-1
 *       - in: query
 *         name: toDate
 *         schema:
 *           type: string
 *           format: date
 *           example: 2026-1-31
 *     responses:
 *       200:
 *         description: Successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occurred.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Post Journal entry
/**
 * @swagger
 * /api/v1/post-journal-entry:
 *   post:
 *     summary: "Post Journal entry"
 *     tags:
 *       - Book Keeper
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - orgId
 *               - date
 *               - particulars
 *               - DebtorId
 *               - CreditorId
 *               - amount
 *             properties:
 *               orgId:
 *                 type: integer
 *                 example: 1
 *               date:
 *                 type: string
 *                 format: date
 *                 example: 2026-1-14
 *               particulars:
 *                 type: string
 *                 example: bought furniture
 *               DebtorId:
 *                 type: integer
 *                 example: 1
 *               CreditorId:
 *                 type: integer
 *                 example: 1
 *               amount:
 *                 type: integer
 *                 example: 50000
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Get Users
/**
 * @swagger
 * /api/v1/get-users:
 *   get:
 *     summary: "get users"
 *     tags:
 *       - Book Keeper
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *          type: string
 *       - in: query
 *         name: page
 *         schema:
 *          type: integer
 *         example: 1
 *       - in: query
 *         name: perPage
 *         schema:
 *          type: integer
 *         example: 10
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Get Roles
/**
 * @swagger
 * /api/v1/get-roles:
 *   get:
 *     summary: "get roles"
 *     tags:
 *       - Book Keeper
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: OrgId
 *         schema:
 *          type: integer
 *         required: true
 *         description: get this from logged in Organization
 *       - in: query
 *         name: search
 *         schema:
 *          type: string
 *       - in: query
 *         name: page
 *         schema:
 *          type: integer
 *         example: 1
 *       - in: query
 *         name: perPage
 *         schema:
 *          type: integer
 *         example: 10
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Get Account Categories
/**
 * @swagger
 * /api/v1/get-account-categories:
 *   get:
 *     summary: "get account categories"
 *     tags:
 *       - Book Keeper
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *          type: string
 *       - in: query
 *         name: page
 *         schema:
 *          type: integer
 *         example: 1
 *       - in: query
 *         name: perPage
 *         schema:
 *          type: integer
 *         example: 10
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Check If Account Exists In Org
/**
 * @swagger
 * /api/v1/check-if-account-exists:
 *   get:
 *     summary: "check if account exists in org"
 *     tags:
 *       - Book Keeper
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: OrgId
 *         schema:
 *          type: integer
 *         required: true
 *       - in: query
 *         name: email
 *         schema:
 *          type: string
 *         required: true
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Check If User Exists
/**
 * @swagger
 * /api/v1/check-if-user-exists:
 *   get:
 *     summary: "check if user exists"
 *     tags:
 *       - Book Keeper
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: handle
 *         schema:
 *          type: string
 *         required: true
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Create Account
/**
 * @swagger
 * /api/v1/create-accounts:
 *   post:
 *     summary: "Create Accounts"
 *     tags:
 *       - Book Keeper
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - OrgId
 *               - accounts
 *             properties:
 *               OrgId:
 *                 type: integer
 *                 example: 1
 *               accounts:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required:
 *                     - name
 *                     - AccCategsM_Id
 *                   properties:
 *                     name:
 *                       type: string
 *                       example: John Doe
 *                       description: Account name
 *                     UserId:
 *                       type: integer
 *                       example: 1
 *                       description: api is '/api/v1/get-users'
 *                     AccCategsM_Id:
 *                       type: integer
 *                       example: 4
 *                       description: api is '/api/v1/get-account-types'
 *                     natureOfAccount:
 *                       type: string
 *                       enum: [null, cash, bank]
 *                       example: cash
 *                       description: Radio buttons should populate if isMember = true. Not a mandatory field
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Get Accounts
/**
 * @swagger
 * /api/v1/get-accounts:
 *   get:
 *     summary: "get accounts"
 *     tags:
 *       - Book Keeper
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: OrgId
 *         schema:
 *          type: string
 *         required: true
 *       - in: query
 *         name: search
 *         schema:
 *          type: string
 *       - in: query
 *         name: page
 *         schema:
 *          type: integer
 *         example: 1
 *       - in: query
 *         name: perPage
 *         schema:
 *          type: integer
 *         example: 10
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Get Accounting Reports
/**
 * @swagger
 * /api/v1/get-accounting-reports:
 *   get:
 *     summary: "Get Accounting Reports"
 *     tags:
 *       - Common
 *       - Book Keeper
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: OrgId
 *         required: true
 *         schema:
 *           type: integer
 *         example: 6
 *         description: The ID of the organization
 *       - in: query
 *         name: MonthsM_Id
 *         schema:
 *           type: integer
 *         example: 12
 *         required: true
 *         description: /get-dropdowns?type=months
 *       - in: query
 *         name: YearsM_Id
 *         schema:
 *           type: integer
 *         example: 24
 *         description: /get-dropdowns?type=years
 *         required: true
 *       - in: query
 *         name: AccountId
 *         schema:
 *           type: integer
 *         example: 1
 *         description: get it from selected ledger
 *     responses:
 *       200:
 *         description: Successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occurred.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Generate Accounting Reports
/**
 * @swagger
 * /api/v1/generate-accounting-reports:
 *   get:
 *     summary: "Generate Accounting Reports"
 *     tags:
 *       - Book Keeper
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: OrgId
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *         description: The ID of the organization
 *       - in: query
 *         name: MonthsM_Id
 *         schema:
 *           type: integer
 *         example: 1
 *         required: true
 *         description: /get-dropdowns?type=months
 *       - in: query
 *         name: YearsM_Id
 *         schema:
 *           type: integer
 *         example: 19
 *         description: /get-dropdowns?type=years
 *         required: true
 *     responses:
 *       200:
 *         description: Successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occurred.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Import journals from excel
/**
 * @swagger
 * /api/v1/import-journals-from-excel:
 *   post:
 *     summary: "import joournals from excel"
 *     tags:
 *       - Book Keeper
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - OrgId
 *               - file
 *             properties:
 *               OrgId:
 *                 type: integer
 *                 example: 1
 *               file:
 *                 type: string
 *                 format: binary
 *                 description: upload excel(.xlsx) file only
 *
 *     responses:
 *       200:
 *         description: The gift created.
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: The gift has been declared successfully.
 */

// Get Cards
/**
 * @swagger
 * /api/v1/get-cards:
 *   get:
 *     summary: "get cards"
 *     tags:
 *       - Common
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *          type: string
 *          enum: [dashboard]
 *         required: true
 *       - in: query
 *         name: search
 *         schema:
 *          type: string
 *       - in: query
 *         name: page
 *         schema:
 *          type: integer
 *         example: 1
 *       - in: query
 *         name: perPage
 *         schema:
 *          type: integer
 *         example: 10
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Download Bulk Upload Template
/**
 * @swagger
 * /api/v1/download-bulk-upload-template:
 *   get:
 *     summary: "download bulk upload template"
 *     tags:
 *       - Book Keeper
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: OrgId
 *         schema:
 *          type: number
 *         required: true
 *         description: Get if from logged in Organization
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Get YearsM and MonthsM
/**
 * @swagger
 * /api/v1/get-years-and-months:
 *   get:
 *     summary: "get years and months"
 *     tags:
 *       - Common
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *          type: string
 *          enum: ['financial-reports', 'test']
 *         required: true
 *       - in: query
 *         name: OrgId
 *         schema:
 *          type: integer
 *          example: 1
 *         required: true
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Update account
/**
 * @swagger
 * /api/v1/update-account:
 *   post:
 *     summary: "update account"
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - OrgId
 *               - account
 *             properties:
 *               OrgId:
 *                 type: integer
 *                 example: 1
 *               account:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: integer
 *                     example: 1
 *                   isActive:
 *                     type: boolean
 *                     example: true
 *
 *     responses:
 *       200:
 *         description: The gift created.
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: The gift has been declared successfully.
 */


// PdfMake Test 
/**
 * @swagger
 * /api/v1/pdfmake-test:
 *   post:
 *     summary: "Pdf Make Test"
 *     tags:
 *       - '@Developer'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - json
 *             properties:
 *               json:
 *                 type: object
 *                 description: pdfmake document definition
 *
 *     responses:
 *       200:
 *         description: Generated PDF
 *         content:
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 */


// Get MonthsM and Quarters
/**
 * @swagger
 * /api/v1/get-months-and-quarters:
 *   get:
 *     summary: "get months and quarters"
 *     tags:
 *       - Common
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *          type: string
 *          enum: ['months', 'quarters', 'monthsAndQuarters']
 *         required: true
 *       - in: query
 *         name: search
 *         schema:
 *          type: string
 *       - in: query
 *         name: page
 *         schema:
 *          type: integer
 *         example: 1
 *       - in: query
 *         name: perPage
 *         schema:
 *          type: integer
 *         example: 10
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Get Keys and Labels
/**
 * @swagger
 * /api/v1/get-keys-and-labels:
 *   get:
 *     summary: "get keys and labels"
 *     tags:
 *       - Common
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: apiEndpoint
 *         schema:
 *          type: string
 *          example: /api/v1/get-accounting-reports
 *         required: true
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// Map Staff Member
/**
 * @swagger
 * /api/v1/map-staff-member:
 *   post:
 *     summary: "Map Staff Member"
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - UserId
 *               - OrgId
 *               - RolesM_Ids
 *             properties:
 *               UserId:
 *                 type: integer
 *                 example: 1
 *                 description: 'method: GET, API:/api/v1/get-users'
 *               OrgId:
 *                 type: integer
 *                 example: 1
 *                 description: 'Pass the currently logged in Organization Id'
 *               RolesM_Ids:
 *                 type: array
 *                 items:
 *                   type: integer
 *                   example: 1
 *                 description: 'method: GET, API:/api/v1/get-users'

 *
 *     responses:
 *       200:
 *         description: Generated PDF
 *         content:
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 */

// Get Staff Members
/**
 * @swagger
 * /api/v1/get-staff-members:
 *   get:
 *     summary: "get staff members"
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: OrgId
 *         schema:
 *          type: integer
 *          example: 1
 *         required: true
 *         description: get this from the currently logged in organization
 *       - in: query
 *         name: search
 *         schema:
 *          type: string
 *       - in: query
 *         name: page
 *         schema:
 *          type: integer
 *         example: 1
 *       - in: query
 *         name: perPage
 *         schema:
 *          type: integer
 *         example: 10
 *       - in: query
 *         name: UserId
 *         schema:
 *          type: integer
 *         description: 'get this from the User record'
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */

// UPdate Staff Member
/**
 * @swagger
 * /api/v1/update-staff-member:
 *   post:
 *     summary: "Update Staff Member"
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - StaffJ_Id
 *               - isActive
 *             properties:
 *               StaffJ_Id:
 *                 type: integer
 *                 example: 1
 *                 description: 'get this from selected Staff Member'
 *               isActive:
 *                 type: boolean
 *                 example: true
 *               RolesM_Ids:
 *                 type: array
 *                 items:
 *                   type: integer
 *                   example: 1
 *                 description: 'method: GET, API:/api/v1/get-roles'

 *
 *     responses:
 *       200:
 *         description: Generated PDF
 *         content:
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 */


// Get Types
/**
 * @swagger
 * /api/v1/get-types:
 *   get:
 *     summary: "get types"
 *     tags:
 *       - Common
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *          type: string
 *       - in: query
 *         name: page
 *         schema:
 *          type: integer
 *         example: 1
 *       - in: query
 *         name: perPage
 *         schema:
 *          type: integer
 *         example: 10
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */


// Get Genders
/**
 * @swagger
 * /api/v1/get-genders:
 *   get:
 *     summary: "get genders"
 *     tags:
 *       - Common
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *          type: string
 *       - in: query
 *         name: page
 *         schema:
 *          type: integer
 *         example: 1
 *       - in: query
 *         name: perPage
 *         schema:
 *          type: integer
 *         example: 10
 *     responses:
 *       200:
 *         description: successful
 *         content:
 *           application/json:
 *             example:
 *               success: true
 *               message: some message
 *       500:
 *         description: Some error occured.
 *         content:
 *           application/json:
 *             example:
 *               success: false
 *               message: Something went wrong. Our team is working to fix this issue.
 */
