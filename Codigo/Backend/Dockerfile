# Cria uma imagem e builda o projeto
FROM maven:3.9.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY . .
RUN mvn clean package -DskipTests

# Copia o build  da primeira etapa e executa
FROM eclipse-temurin:17-jdk
WORKDIR /app
ENV TZ=America/Sao_Paulo
ENV JAVA_TOOL_OPTIONS="-Duser.timezone=America/Sao_Paulo"
COPY --from=build /app/target/*.jar app.jar

CMD ["java", "-jar", "app.jar"]
