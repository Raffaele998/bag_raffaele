#!/bin/bash
if [ "$1" = "" ] || [ "$2" = "" ] || [ "$1" = "-h" ]
then
    echo 'Usage: mteupdate.sh update_mte_directory bag2_repository_clone  (absolut path),'
    echo 'or mteupdate.sh -a update_mtes_main_directory bag2_repository_clone'
elif [[ "$1" = /* ]] && [[ "$2" = /* ]]
then
    if [ ! -d "$1" ]
    then
        echo "Directory $1 does not exist!"
    else
        if [ -d "$2" ]
        then
            cp -rv $2/server $1/
            if [ ! -d "$1/userlayer" ]
            then
                echo "Creating user uploaded layers direcotry"
                mkdir $1/userlayers
                chmod 777 $1/userlayers
                echo "done"
            fi
            if [ ! -d "$1/plugins" ]
            then
                echo "Creating plugins directory"
                mkdir $1/plugins
                echo "done"
            fi
            if [ ! -d "$1/log" ]
            then
                echo "Creating log directory"
                mkdir $1/log
                chmod 777 $1/log
                echo "done"
            fi
            echo "Done"
        else
            echo "$2 does not exist!"
        fi
    fi
elif [ "$1" = "-a" ] && [[ "$2" = /* ]] && [[ "$3" = /* ]]
then
    if [ ! -e "$2/mtes.txt" ]
    then
        echo "File mtes does not exist!"
    else 
        if [ ! -d "$2" ]
        then
            echo "Directory $2 does not exist!"
        else
            if [ -d "$2" ]
            then
                while read -r line; 
                do 
                    if [ ! -d "$2/$line" ]
                    then
                        echo "Directory $2/$line does not exist!"
                        echo "---------------------------------------------------------------------------------"
                        echo " "
                    else
                        cp -rv $3/server $2/$line
                        echo -e "$2/$line done"
                        echo "---------------------------------------------------------------------------------"
                        echo " "
                    fi
                done < "$2/mtes.txt"
            else
            echo "$2 does not exist!"
            fi
        fi
    fi
else
    echo "$1 and $2 must be absolute path"
fi