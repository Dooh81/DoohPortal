#!/bin/bash

# DoohPortal V2 Setup Script for Ubuntu 24.04 (Oracle Cloud)

echo "🚀 Starting DoohPortal V2 Environment Setup..."

# 1. Update System
sudo apt update && sudo apt upgrade -y

# 2. Install Python & Pip
sudo apt install -y python3 python3-pip python3-flask python3-flask-cors

# 3. Firewall Configuration (Port 5000)
echo "🚧 Configuring Firewall for Port 5000..."
sudo ufw allow 5000/tcp
sudo iptables -I INPUT 1 -p tcp --dport 5000 -j ACCEPT
sudo apt install iptables-persistent -y
sudo netfilter-persistent save

# 4. Success Message
echo "------------------------------------------------"
echo "✅ Setup Complete!"
echo "Now you can run the server using:"
echo "pm2 start DoohPortalServer.py --name 'dooh-portal' --interpreter python3"
echo "------------------------------------------------"
