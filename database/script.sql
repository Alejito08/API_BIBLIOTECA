SET NAMES utf8mb4;

DROP DATABASE IF EXISTS biblioteca_sena;
CREATE DATABASE biblioteca_sena CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE biblioteca_sena;

CREATE TABLE categorias (
  id INT NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(60) NOT NULL,
  descripcion VARCHAR(255) NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_categorias_nombre UNIQUE (nombre)
) ENGINE=InnoDB;

CREATE TABLE autores (
  id INT NOT NULL AUTO_INCREMENT,
  nombres VARCHAR(80) NOT NULL,
  apellidos VARCHAR(80) NOT NULL,
  nacionalidad VARCHAR(60) NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB;

CREATE TABLE aprendices (
  id INT NOT NULL AUTO_INCREMENT,
  documento VARCHAR(15) NOT NULL,
  nombres VARCHAR(80) NOT NULL,
  apellidos VARCHAR(80) NOT NULL,
  email VARCHAR(120) NOT NULL,
  ficha VARCHAR(10) NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (id),
  CONSTRAINT uq_aprendices_documento UNIQUE (documento),
  CONSTRAINT uq_aprendices_email UNIQUE (email)
) ENGINE=InnoDB;

CREATE TABLE libros (
  id INT NOT NULL AUTO_INCREMENT,
  isbn VARCHAR(20) NOT NULL,
  titulo VARCHAR(150) NOT NULL,
  anio_publicacion SMALLINT NULL,
  ejemplares_total INT NOT NULL,
  ejemplares_disponibles INT NOT NULL,
  categoria_id INT NOT NULL,
  autor_id INT NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT uq_libros_isbn UNIQUE (isbn),
  CONSTRAINT ck_libros_anio CHECK (anio_publicacion BETWEEN 1450 AND 2100),
  CONSTRAINT ck_libros_total CHECK (ejemplares_total >= 1),
  CONSTRAINT ck_libros_disponibles CHECK (ejemplares_disponibles BETWEEN 0 AND ejemplares_total),
  CONSTRAINT fk_libros_categorias FOREIGN KEY (categoria_id) REFERENCES categorias (id) ON DELETE RESTRICT,
  CONSTRAINT fk_libros_autores FOREIGN KEY (autor_id) REFERENCES autores (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE prestamos (
  id INT NOT NULL AUTO_INCREMENT,
  libro_id INT NOT NULL,
  aprendiz_id INT NOT NULL,
  fecha_prestamo DATE NOT NULL DEFAULT (CURRENT_DATE),
  fecha_limite DATE NOT NULL,
  fecha_devolucion DATE NULL,
  estado ENUM('activo', 'devuelto') NOT NULL DEFAULT 'activo',
  observaciones VARCHAR(255) NULL,
  PRIMARY KEY (id),
  CONSTRAINT ck_prestamos_fecha_limite CHECK (fecha_limite >= fecha_prestamo),
  CONSTRAINT fk_prestamos_libros FOREIGN KEY (libro_id) REFERENCES libros (id) ON DELETE RESTRICT,
  CONSTRAINT fk_prestamos_aprendices FOREIGN KEY (aprendiz_id) REFERENCES aprendices (id) ON DELETE RESTRICT
) ENGINE=InnoDB;