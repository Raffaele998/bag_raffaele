<?xml version="1.0" encoding="ISO-8859-1"?>
<StyledLayerDescriptor version="1.0.0" 
    xsi:schemaLocation="http://www.opengis.net/sld StyledLayerDescriptor.xsd" 
    xmlns="http://www.opengis.net/sld" 
    xmlns:ogc="http://www.opengis.net/ogc" 
    xmlns:xlink="http://www.w3.org/1999/xlink" 
    xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <NamedLayer>
    <Name>Point</Name>
    <UserStyle>
      <Title>Point</Title>
      <FeatureTypeStyle>
        <Rule>
          <PointSymbolizer>
            <Graphic>
              <Mark>
                <WellKnownName>%MARK%</WellKnownName>
                <Fill>
                  <CssParameter name="fill">#%FILL%</CssParameter>
                </Fill>
                <Stroke>
                  <CssParameter name="stroke">#%STROKE%</CssParameter>
                  <CssParameter name="stroke-width">%STROKE-WIDTH%</CssParameter>
                </Stroke>
              </Mark>
              <Size>%SIZE%</Size>
            </Graphic>
          </PointSymbolizer>
        </Rule>
      </FeatureTypeStyle>
    </UserStyle>
  </NamedLayer>
</StyledLayerDescriptor>
