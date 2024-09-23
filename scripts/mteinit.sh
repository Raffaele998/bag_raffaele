#!/bin/bash
if [ "$1" = "" ] || [ "$2" = "" ] || [ "$1" = "-h" ]
then
    echo 'Usage: mteinit.sh new_mte_directory bag2_repository_clone  (absolut path)'
elif [[ "$1" = /* ]] && [[ "$2" = /* ]]
then
    if [ -d "$1" ]
    then
        echo "Directory $1 still exist!"
    else
        if [ -d "$2" ]
        then
            ##ls -l $bag2/*
            mkdir $1
            ln -sv $2/* $1/
            rm -r $1/etc
            rm -r $1/server
            rm -r $1/plugins
            rm -r $1/userlayers
            mkdir $1/etc
            ln -sv $2/etc/i18n $1/etc/
            cp -rv $2/server $1/
            mkdir $1/raster
            mkdir $1/vector
            mkdir $1/plugins
            mkdir $1/userlayers
            chmod 777 $1/userlayers
            mkdir $1/log
            chmod 777 $1/log
            echo "Done"
        else
            echo "$2 does not exist!"
        fi
    fi
else
    echo "$1 and $2 must be absolute path"
fi