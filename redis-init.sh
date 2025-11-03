#!/bin/sh
set -e

# Redis initialization script for username (ACL) and password setup
# Supports: username + password, password only, or no auth

ACL_FILE="/data/users.acl"

if [ -n "$REDIS_USERNAME" ] && [ -n "$REDIS_PASSWORD" ]; then
  # Use ACL-based authentication with username
  echo "Setting up Redis with ACL user: $REDIS_USERNAME"
  
  # Check if ACL file exists (persisted from previous run)
  if [ -f "$ACL_FILE" ]; then
    echo "Found existing ACL file, using it"
    exec redis-server --requirepass "$REDIS_PASSWORD" --aclfile "$ACL_FILE"
  else
    # First run: create ACL user
    echo "First run: creating ACL user"
    
    # Start Redis in background with master password
    redis-server --requirepass "$REDIS_PASSWORD" --daemonize yes
    
    # Wait for Redis to be ready
    sleep 2
    
    # Create ACL user with username and password
    redis-cli -a "$REDIS_PASSWORD" ACL SETUSER "$REDIS_USERNAME" on ">$REDIS_PASSWORD" +@all ~* || true
    
    # Save ACL configuration
    redis-cli -a "$REDIS_PASSWORD" ACL LIST > "$ACL_FILE" || true
    
    # Shutdown
    redis-cli -a "$REDIS_PASSWORD" shutdown || true
    
    # Start Redis normally with ACL file
    exec redis-server --requirepass "$REDIS_PASSWORD" --aclfile "$ACL_FILE"
  fi
elif [ -n "$REDIS_PASSWORD" ]; then
  # Use simple password authentication (no username)
  echo "Setting up Redis with password authentication"
  exec redis-server --requirepass "$REDIS_PASSWORD"
else
  # No authentication
  echo "Starting Redis without authentication"
  exec redis-server
fi
