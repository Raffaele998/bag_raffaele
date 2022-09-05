#!/bin/bash
if [ "$1" = "" ] || [ "$2" = "" ] || [ "$1" = "-h" ]
then
    echo 'Usage: mteupdate.sh update_mte_directory bag2_repository_clone  (absolut path)'
elif [[ "$1" = /* ]] && [[ "$2" = /* ]]
then
    if [ ! -d "$1" ]
    then
        echo "Directory $1 does not exist!"
    else
        if [ -d "$2" ]
        then
            cp -rv $2/server $1/
            echo "Done"
        else
            echo "$2 does not exist!"
        fi
    fi
else
    echo "$1 and $2 must be absolute path"
fi