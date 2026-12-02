//PROCESA LA LOGICA DE LAS ORGANIZACIONES ALMACENA EL CRUD
import { Request, Response } from 'express';
//Consultan la base de datos para obtener o modificar información
import { OrganizacionModel, OrganizacionDB } from '../models/organizacionModel';
import { UsuarioModel } from '../models/usuarioModel';
import { hashPassword } from '../utils/auth';// funcion para incriptar contraseñas

<<<<<<< HEAD:frontend_web/backend/src/controllers/organizationController.ts
const mapOrgToFrontend = (org: OrganizacionDB) => {// Actua como un "traductor" entre la base de datos y la pantalla del usuario
=======
const parseSafeJSON = (val: any, fallback: any = {}) => {
  if (!val) return fallback;
  if (typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
};

const mapOrgToFrontend = (org: OrganizacionDB) => {
>>>>>>> main:backend/src/controllers/organizationController.ts
  return {
    id: `org_${org.id_organizacion}`,
    nombre: org.nombre,
    direccion: org.direccion || '',
    telefono: org.telefono || '',
    correo: org.correo,
    descripcion: org.descripcion || '',
    nit: org.nit || '',
    representante_legal: org.representante_legal || '',
    barrio: org.barrio || 'Kennedy Central',
    localidad: 'Kennedy',
    ciudad: 'Bogotá',
    departamento: 'Bogotá D.C.',
    pais: 'Colombia',
    categoria: org.categoria || '',
    logo: org.logo || '',
    fotoPortada: org.foto_portada || '',
    sitioWeb: org.sitio_web || '',
    redesSociales: parseSafeJSON(org.redes_sociales, {}),
    mision: org.mision || '',
    vision: org.vision || '',
    latitud: org.latitud !== undefined ? org.latitud : null,
    longitud: org.longitud !== undefined ? org.longitud : null,
    verificada: Boolean(org.verificada),
    estadoVerificacion: org.estado_verificacion || (org.verificada ? 'aprobada' : 'no_solicitado')
  };
};

export const OrganizationController = {
  //Consulta todas la organizaciones
  async getAll(req: Request, res: Response) {//Llama al modelo de la base de datos
    try {
      const orgs = await OrganizacionModel.getAll();
      return res.status(200).json({
        success: true,
        message: 'Organizaciones recuperadas correctamente.',
        data: orgs.map(mapOrgToFrontend)// "Traduce" para ver en el frontend
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        message: err.message,
        errors: []
      });
    }
  },
//Consulta la organizacion segun su ID
  async getById(req: Request, res: Response) {
    try {
      // Soportar IDs en formato string 'org_X' o número X
      const rawId = req.params.id;
      const id = parseInt(rawId.replace('org_', ''), 10);
      
      const org = await OrganizacionModel.getById(id);
      if (!org) {
        return res.status(404).json({
          success: false,
          message: 'Organización no encontrada.',
          errors: []
        });
      }
      return res.status(200).json({
        success: true,
        message: 'Organización recuperada.',
        data: mapOrgToFrontend(org)
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        message: err.message,
        errors: []
      });
    }
  },
//Crear una organizacion
  async create(req: Request, res: Response) {
    try {
      const { 
        nombre, direccion, correo, password, telefono, descripcion,
        latitud, longitud, barrio, categoria, nit, representante_legal, logo, foto_portada, fotoPortada,
        sitio_web, sitioWeb, redes_sociales, redesSociales, mision, vision
      } = req.body;
      
      const existingUser = await UsuarioModel.getByEmail(correo);
      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: 'El correo electrónico ya está registrado por otra cuenta.',
          errors: []
        });
      }

      const hashedPassword = await hashPassword(password);

      // Envía a la base de datos la información completa de la fundación para guardarla en la tabla principal de organizaciones
      const id_organizacion = await OrganizacionModel.create({
        nombre,
        direccion,
        correo,
        password: hashedPassword,
        telefono: telefono || '+57 300 000 0000',
        descripcion: descripcion || '',
        estado: 1,
        latitud: latitud !== undefined ? Number(latitud) : null,
        longitud: longitud !== undefined ? Number(longitud) : null,
        barrio: barrio || 'Kennedy Central',
        categoria: categoria || '',
        nit: nit || '',
        representante_legal: representante_legal || '',
        logo: logo || '',
        foto_portada: foto_portada || fotoPortada || '',
        sitio_web: sitio_web || sitioWeb || '',
        redes_sociales: typeof (redes_sociales || redesSociales) === 'object' ? JSON.stringify(redes_sociales || redesSociales) : (redes_sociales || redesSociales || ''),
        mision: mision || '',
        vision: vision || ''
      });

      // Permite que podamos iniciar secion
      await UsuarioModel.create({
        rol: 'Organizacion',
        nombre1: nombre,
        apellido1: 'Organización',
        telefono: telefono || '+57 300 000 0000',
        correo,
        password: hashedPassword,
        barrio: barrio || 'Kennedy Central',
        direccion: direccion || '',
        estado: 1
      });
//Confirma que los datos se guardaron correctamente
      const org = await OrganizacionModel.getById(id_organizacion);
      if (!org) throw new Error('Error al recuperar la organización creada.');

      return res.status(201).json({
        success: true,
        message: 'Organización registrada con éxito.',
        data: mapOrgToFrontend(org)
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        message: err.message || 'Error al registrar la organización.',
        errors: []
      });
    }
  },
// Actualizar una organizacion
  async update(req: Request, res: Response) {
    try {
      const rawId = req.params.id;
      const id = parseInt(rawId.replace('org_', ''), 10);
      const {
        nombre, direccion, correo, password, telefono, descripcion,
        nit, representante_legal, barrio, categoria, logo, foto_portada, fotoPortada,
        sitio_web, sitioWeb, redes_sociales, redesSociales, mision, vision,
        latitud, longitud
      } = req.body;

      // Recuperar actual para saber el correo y sincronizar con usuario
      const currentOrg = await OrganizacionModel.getById(id);
      if (!currentOrg) {
        return res.status(404).json({
          success: false,
          message: 'Organización no encontrada.',
          errors: []
        });
      }
    /*
    *Va campo por campo revisando si viene un valor. Si el usuario envió un nuevo teléfono, guarda el teléfono en updateData.
     Si no envió la ciudad,la ignora para no sobrescribir o borrar la ciudad actual que ya está en la base de datos.
    */ 
      const updateData: Partial<OrganizacionDB> = {};
      if (nombre !== undefined) updateData.nombre = nombre;
      if (direccion !== undefined) updateData.direccion = direccion;
      if (telefono !== undefined) updateData.telefono = telefono;
      if (correo !== undefined) updateData.correo = correo;
      if (descripcion !== undefined) updateData.descripcion = descripcion;
      if (nit !== undefined) updateData.nit = nit;
      if (representante_legal !== undefined) updateData.representante_legal = representante_legal;
      if (barrio !== undefined) updateData.barrio = barrio;
      if (categoria !== undefined) updateData.categoria = categoria;
      if (logo !== undefined) updateData.logo = logo;
      if (foto_portada !== undefined || fotoPortada !== undefined) updateData.foto_portada = foto_portada || fotoPortada;
      if (sitio_web !== undefined || sitioWeb !== undefined) updateData.sitio_web = sitio_web || sitioWeb;
      if (redes_sociales !== undefined || redesSociales !== undefined) {
        const rawRedes = redes_sociales || redesSociales;
        updateData.redes_sociales = typeof rawRedes === 'object' ? JSON.stringify(rawRedes) : rawRedes;
      }
      if (mision !== undefined) updateData.mision = mision;
      if (vision !== undefined) updateData.vision = vision;
      if (latitud !== undefined) updateData.latitud = latitud !== null ? Number(latitud) : null;
      if (longitud !== undefined) updateData.longitud = longitud !== null ? Number(longitud) : null;
      
      if (password) {
        updateData.password = await hashPassword(password);
      }

      // Actualiza la tabla organizaciones
      const ok = await OrganizacionModel.update(id, updateData);
      if (!ok) {
        return res.status(404).json({
          success: false,
          message: 'Organización no encontrada.',
          errors: []
        });
      }

      // 2. Sincronizar con el usuario correspondiente en `usuarios`
      const user = await UsuarioModel.getByEmail(currentOrg.correo);
      if (user) {
        const userUpdate: any = {};
        if (nombre !== undefined) userUpdate.nombre1 = nombre;
        if (correo !== undefined) userUpdate.correo = correo;
        if (password) userUpdate.password = updateData.password;
        if (telefono !== undefined) userUpdate.telefono = telefono;
        await UsuarioModel.update(user.id_usuario, userUpdate);
      }

      const org = await OrganizacionModel.getById(id);
      if (!org) throw new Error('Organización no encontrada.');//Vuelve a consultar la organización recién modificada para asegurarse de tener la versión más reciente
      return res.status(200).json({//Responde con un codigo 200 ok
        success: true,
        message: 'Organización actualizada correctamente.',
        data: mapOrgToFrontend(org)// "Traduce en el frontend"
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        message: err.message,
        errors: []
      });
    }
  },
//Eliminar la organizacion
  async delete(req: Request, res: Response) {
    try {
      const rawId = req.params.id;
      const id = parseInt(rawId.replace('org_', ''), 10);

      const org = await OrganizacionModel.getById(id);
      if (!org) {
        return res.status(404).json({
          success: false,
          message: 'Organización no encontrada.',
          errors: []
        });
      }

      // 1. Eliminar de `organizaciones`
      await OrganizacionModel.delete(id);

      // 2. Eliminar de `usuarios` solo si su rol actual sigue siendo Organizacion
      const user = await UsuarioModel.getByEmail(org.correo);
      if (user && (user.rol || '').toLowerCase() === 'organizacion') {
        await UsuarioModel.delete(user.id_usuario);
      }

      return res.status(200).json({
        success: true,
        message: 'Organización eliminada correctamente.',
        data: { id: `org_${id}` }
      });
    } catch (err: any) {
      return res.status(500).json({
        success: false,
        message: err.message,
        errors: []
      });
    }
  }
};
