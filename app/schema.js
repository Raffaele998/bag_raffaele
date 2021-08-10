var datasetsSchema={ 
    "type": "array", 
    "definitions": {},  
    "items": {
        "type": "object",
        "properties": {
            "name": {
                "type": "string",
                "title": "The Name Schema ", 
                "default": "", 
                "examples": [
                    "extras"
                ]
            }, 
            "title": {
                "type": "string", 
                "title": "The Title Schema ", 
                "default": "", 
                "examples": [
                    "Extras"
                ]
            }, 
            "expanded": {
                "type": "boolean", 
                "title": "The Expanded Schema ", 
                "default": false, 
                "examples": [
                    false
                ]
            }, 
            "items": {
                "type": "array", 
                "items": {
                    "type": "object",
                    "properties": {
                        "name": {
                            "type": "string", 
                            "title": "The Name Schema ", 
                            "default": "", 
                            "examples": [
                                "locations"
                            ]
                        }, 
                        "title": {
                            "type": "string", 
                            "title": "The Title Schema ", 
                            "default": "", 
                            "examples": [
                                "Locations"
                            ]
                        }, 
                        "type": {
                            "enum":["vector","raster","tsraster","tsvector"],
                            "title": "The Type Schema ", 
                            "default": "", 
                            "examples": [
                                "vector"
                            ]       
                        }, 
                        "menu": {
                            "type": "array"
                        }, 
                        "tools": {
                            "type": "array", 
                            "items": { 
                                "enum": [
                                    "info", 
                                    "infoT",
                                    "attributesT",
                                    "ZSRaster",
                                    "timetools", 
                                    "ZSVector",
                                    "SBMaster",
                                    "SBSlave",
                                    "downloadlayer"
                                ]
                            }
                        }, 
                        "visibility": {
                            "type": "boolean", 
                            "title": "The Visibility Schema ", 
                            "default": false, 
                            "examples": [
                                false
                            ]
                        },
                        "chart": {
                            "type": "string", 
                            "title": "The Title Schema ", 
                            "default": "", 
                            "examples": [
                                "line"
                            ]
                        },
                        "bounds": {
                            "type": "array"
                        },
                        "date": {
                            "type": "array",
                            "description":"Date in tsraster in 'YYYYMMDD' format"
                        },
                        "references": {
                            "type": "object", 
                            "properties": {
                                "geoserver": {
                                    "type": "string", 
                                    "title": "The Geoserver Schema ", 
                                    "default": "", 
                                    "examples": [
                                        "duero:locations"
                                    ]
                                }, 
                                "type": {
                                    "type": "string", 
                                    "title": "The Type Schema ", 
                                    "default": "", 
                                    "examples": [
                                        "postgis"
                                    ]
                                }, 
                                "datum": {
                                    "type": "string", 
                                    "title": "The Datum Schema ", 
                                    "default": "", 
                                    "examples": [
                                        "locations"
                                    ]
                                }, 
                                "fidfield": {
                                    "type": "string", 
                                    "title": "The Fidfield Schema ", 
                                    "default": "", 
                                    "examples": [
                                        "ident"
                                    ]
                                }, 
                                "idfield": {
                                    "type": "string", 
                                    "title": "The Idfield Schema ", 
                                    "default": "", 
                                    "examples": [
                                        "ident"
                                    ]
                                }, 
                                "precalculated": {
                                    "type": "boolean", 
                                    "title": "The Precalculated Schema ", 
                                    "default": false, 
                                    "examples": [
                                        false
                                    ]  
                                }
                            }
                        }
                    },
                    "required":["name","title"]
                }
            }
        },
        "required":["name","title"]
    }
}