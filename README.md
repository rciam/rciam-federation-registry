# Introduction

The federation registry provides a secure web interface through which service operators can register and manage their
OpenID Connect and SAML based service. A federation registry instance can serve multiple tenants and supports different
AAI proxy technologies([Keycloak](https://www.keycloak.org/), [SimpleSAMLphp](https://simplesamlphp.org/), [SATOSA](https://daasi.de/en/satosa-a-modular-proxy/)
(TODO), [MITREid Connect](https://github.com/mitreid-connect/)). Services can be managed through the portal and are
deployed by sending configuration messages to [deployment agents](https://github.com/rciam/rciam-federation-registry-agent)
that run in parallel with this project. Messages are exchanged using [ARGO Messaging Service](https://grnet.gr/en/services/computing-and-storage-services/argo-messaging-service/).

Federation registry is consisted of three node.js projects:

- federation-registry-frontend: A front-end portal created with ReactJS
- federation-registry-backend-api: An API created with Express.js
- federation-registry-backend-ams-agent: An agent that uses the api and communicates with ams

**Usefull Links**
- [Documentation](https://federation.rciam.grnet.gr/)
- [Swagger Documentation](https://federation.rciam.grnet.gr/swagger-ui/dist/)
- [Ansible Role](https://github.com/rciam/rciam-deploy)
- [Deployment Agents](https://github.com/rciam/rciam-federation-registry-agent)

## Running the project

The deployment process has been automated with the use of [Ansible](https://www.ansible.com/). You can find the Ansible role in [this repository](https://github.com/rciam/rciam-deploy/tree/master).     

### Dependencies

Federation Registry requires [Node.js](https://nodejs.org/en/) and a [PostgreSQL](https://www.postgresql.org/) database
to run. Minimum supported versions:

- Node.js 22
- PostgreSQL 15

### Database

A PostgreSQL database should be created using the schema described in **_db_schema.sql_**

### Configuration


If we need to set the project to communicate with deployment agents we will need the following from the ams setup:

- the base url of the ams installation
- the project name
- a user token with access to the publish topics
- a verification hash for the push endpoint
- an authorization key for the push endpoint


#### **Initialise/Configure Tenant**

1) Setup the tenants configuration file.
```
federation-registry-backend-api/JavaScript/config.json
```

2) Initialise tenant in the database.  An example of an initialisation script can be seen in the **setup_tenant.sql** file
- **Authentication:** Configure the Issuer that will be used for authentication providing also the Client Id and Client Secret.
- **User Roles:**  Configure the user roles and the entitlements that grant them and associate the with [role actions](#role-actions).  (The use of the example roles is recommended) 
- **Deployment Agents:** Configure the deployment agents that will be connected to the Federation Registry instance.

\*Note: If you are running federation registry in a development instance consider using a [mock deployer](https://github.com/rciam/rciam-federation-registry-agent/tree/mock-deployer). 


##### Custom country options

A tenant can add non-standard entries to the service form's **Select country** field. Add `custom_countries` to the existing top-level `form` object in the tenant configuration file:

```json
"custom_countries": [
  {
    "countryName": "International organisation",
    "countryShortCode": "INT"
  },
  {
    "countryName": "(ERIC) European Research Infrastructure Consortium",
    "countryShortCode": "ERIC"
  }
]
```

Custom entries appear before the standard library countries. Codes are case-insensitive and are stored in lowercase. Entries with missing or invalid names/codes, duplicate codes, or codes that collide with standard countries are ignored. 

#### **Backend API**

**Configure Environment File**
`federation-registry-backend-api/JavaScript/.env`

```shell
EXPRESS_BASE = base_api_url
AMS_AGENT_KEY=authentication_key_for_ams_agent
AMS_AUTH_KEY=authorization_key_for_push_subscription
AMS_VER_HASH = verification_hash_used_to_activate_push_subscription
ADMIN_AUTH_KEY = authorization_key_for_administrative_routes
CORS = external_urls_allowed
TOKEN_KEY = token_used_for_encription
LOG_DESTINATIONS = both
LOG_IGNORE_PATTERNS =
EXPRESS_TRUST_PROXY = false
```

Logging variables:

- `LOG_DESTINATIONS` selects where application, access, and error logs are written. Valid values are `console`, `file`, and `both`; the default and fallback for unsupported values is `both`. File logs are written to `federation-registry-backend-api/JavaScript/logs/logs.log`, so the backend process must be able to write to that directory.
- `LOG_IGNORE_PATTERNS` is an optional comma-separated list of exact request URLs to exclude from access logging. These values are not regular expressions or glob patterns. `/agent/get_new_configurations` is always excluded. This setting does not suppress application or error logs.
- `EXPRESS_TRUST_PROXY` configures Express `trust proxy` and therefore which address is recorded as the client IP in access logs. It accepts `false`, `true`, a proxy hop count, or an Express-compatible IP/subnet value such as `loopback` or `10.0.0.0/8`. Keep it `false` unless the deployment's trusted reverse-proxy topology is known; an overly broad value can allow spoofed forwarding headers to affect the logged address.

**Configure Database File**
`federation-registry-backend-api/db-config/db-config.json`

```json
{
  "database": "federation_registry_db",
  "host": "localhost",
  "password": "postgres",
  "port": 5432,
  "user": "postgres"
}
```

#### **Front End**

For the frontend we need to configure where the backend api is located:
`federation-registry-frontend/src/config.json`

```json
{
  "host": {
    "tenant1":"http://localhost:5000/",
    "tenant2":"http://localhost:5000/"
  },
  "basename": "/",
  "check_url_reachability": false
}
```

`check_url_reachability` lets the browser fetch the urls users type to warn that they are unreachable,
and preview a logo from its own address. Off as shipped, which is what a deployment whose
Content-Security-Policy restricts `connect-src` wants; urls are validated by syntax either way. The
file is compiled into the bundle, so rebuild the image after a change.

#### Metadata endpoint migration

The unauthenticated `GET /util/metadata_info` endpoint has been removed. Consumers must use
`GET /tenants/{tenant}/util/metadata_info`, send the existing tenant session cookie or bearer token,
and read error details from the JSON `error` field instead of the HTTP reason phrase. There is no
fetching compatibility alias: retaining the old public endpoint would restore the SSRF exposure.

Deploy the backend and frontend from the same release together. Before upgrading, inspect access
logs for calls to `/util/metadata_info` and migrate scripts, monitors, generated clients, and external
integrations. A rollback must roll back both components. After deployment, monitor 400, 401, 413,
422, 429, 502, and 504 responses from the new endpoint. This endpoint authenticates the caller but
does not verify XML signatures or establish trust in the metadata publisher.

#### **AMS Agent**

Ams Agent is responsible for
- Creating the necessary Topics and Subscriptions in the AMS.
- Pushing Deployment messages from the Federation Registry to the AMS. 
To configure the ams we must set the environmental variables:

```shell
AMS_PROJECT=ams-project
AMS_BASE_URL=ams-url
AMS_USER_TOKEN= user-token
AMS_ADMIN_TOKEN= admin-user-token
EXPRESS_URL=base-url-api
EXPRESS_KEY=authentication_key_for_ams_agent
ENV=installation_environment
```

### Installing Node Modules

Install node modules for all three node projects:

```shell
$ cd federation-registry-backend-api
$ npm install
$ cd ../federation-registry-frontend
$ npm install
$ cd ../federation-registry-backend-ams-agent
$ npm install
```

### Run the project

To run the federation-registry-backend-api:

```shell
$ cd federation-registry-backend-api/JavaScript
$ node index.js
```

To run the federation-registry-frontend:

```shell
$ cd federation-registry-frontend
$ npm start
```

To run the federation-registry-backend-ams-agent:

```shell
$ cd federation-registry-backend-ams-agent
$ node app.js
```

### Role Actions

Each user role is associated with a set of actions. Here is a list of the supported actions. 

##### Simple Actions 

- **get_user**: User has access to it's own personal information.
- **get_own_services**: User can get a list of their services.
- **get_own_service**: User can view their own services.
- **get_own_petitions**: User can view requests for their services.
- **get_own_petition**: User can view requests for services owned by them.
- **add_own_petition**: User can create new requests.
- **update_own_petition**: User can update requests for services they own.
- **delete_own_petition**: User can cancel requests for their services.
- **review_own_petition**: User can review requests for services they own in a testing environment. 
##### Admin Actions
- **get_service**: User can view any service.
- **get_services**: User can get a list of all services and requests.
- **get_petition**: User has access to all requests.
- **get_petitions**: Allows User to see all available requests.
- **review_petition**: Allows User to review a request.
- **review_notification**: User gets a notification when new requests are submitted.
- **review_restricted**: User can review a request in a restricted environment.
- **send_notifications**: Allows Users to send notifications to service owners. 
- **invite_to_group**: User can manage owners of any service.
- **error_action**: User can troubleshoot deployment errors 
- **manage_tags**: User can add tags to any service.
- **view_groups**: User can view any group. 
- **view_errors**: User has access to the deployment errors.
- **export_services**: User can export services.
