#!/bin/bash
export NODE_PATH=$(npm root -g); timeout 58 node shot.js film $1 $2 ${3:-.3}
