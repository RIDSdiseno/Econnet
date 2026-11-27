import { useEffect, useState } from "react";
import {
  Button, Card, Form, Input, Modal, Popconfirm,
  Switch, Table, Tag, message, Space, Badge, Tooltip,
} from "antd";
import {
  PlusOutlined, EditOutlined, DeleteOutlined,
  KeyOutlined, ReloadOutlined, CheckCircleOutlined, StopOutlined,
} from "@ant-design/icons";
import { useAuth } from "../../context/AuthContext";
import {
  listarConveniosAdmin,
  crearConvenioAdmin,
  actualizarConvenioAdmin,
  eliminarConvenioAdmin,
  crearCodigoConvenioAdmin,
  toggleCodigoConvenioAdmin,
  eliminarCodigoConvenioAdmin,
} from "../../services/adminApi";

export default function AdminConvenios() {
  const { token } = useAuth();
  const [convenios, setConvenios] = useState([]);
  const [cargando, setCargando] = useState(false);

  // Modal convenio
  const [modalConvenio, setModalConvenio] = useState(false);
  const [editando, setEditando] = useState(null);
  const [formConvenio] = Form.useForm();
  const [guardando, setGuardando] = useState(false);

  // Modal código
  const [modalCodigo, setModalCodigo] = useState(null); // convenioId
  const [formCodigo] = Form.useForm();
  const [guardandoCodigo, setGuardandoCodigo] = useState(false);

  const cargar = async () => {
    setCargando(true);
    try {
      setConvenios(await listarConveniosAdmin(token));
    } catch {
      message.error("Error al cargar convenios");
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => { cargar(); }, []);

  // ── CRUD Convenio ──────────────────────────────────────

  const abrirCrear = () => {
    setEditando(null);
    formConvenio.resetFields();
    setModalConvenio(true);
  };

  const abrirEditar = (c) => {
    setEditando(c);
    formConvenio.setFieldsValue({
      nombre: c.nombre,
      tipo: c.tipo,
      descripcion: c.descripcion || "",
      activo: c.activo,
    });
    setModalConvenio(true);
  };

  const guardarConvenio = async () => {
    const valores = await formConvenio.validateFields();
    setGuardando(true);
    try {
      if (editando) {
        await actualizarConvenioAdmin(token, editando.id, valores);
        message.success("Convenio actualizado");
      } else {
        await crearConvenioAdmin(token, valores);
        message.success("Convenio creado");
      }
      setModalConvenio(false);
      cargar();
    } catch (e) {
      message.error(e.message);
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async (id) => {
    try {
      await eliminarConvenioAdmin(token, id);
      message.success("Convenio eliminado");
      cargar();
    } catch (e) {
      message.error(e.message);
    }
  };

  // ── CRUD Código ────────────────────────────────────────

  const guardarCodigo = async () => {
    const { codigo } = await formCodigo.validateFields();
    setGuardandoCodigo(true);
    try {
      await crearCodigoConvenioAdmin(token, modalCodigo, codigo);
      message.success("Código creado");
      formCodigo.resetFields();
      cargar();
    } catch (e) {
      message.error(e.message);
    } finally {
      setGuardandoCodigo(false);
    }
  };

  const toggleCodigo = async (convenioId, codigoId, activo) => {
    try {
      await toggleCodigoConvenioAdmin(token, convenioId, codigoId, activo);
      cargar();
    } catch (e) {
      message.error(e.message);
    }
  };

  const eliminarCodigo = async (convenioId, codigoId) => {
    try {
      await eliminarCodigoConvenioAdmin(token, convenioId, codigoId);
      message.success("Código eliminado");
      cargar();
    } catch (e) {
      message.error(e.message);
    }
  };

  // ── Tabla convenios ────────────────────────────────────

  const columnas = [
    {
      title: "Nombre",
      dataIndex: "nombre",
      render: (v, c) => (
        <span>
          <strong>{v}</strong>{" "}
          <Tag color="blue" style={{ marginLeft: 4 }}>{c.tipo}</Tag>
        </span>
      ),
    },
    {
      title: "Descripción",
      dataIndex: "descripcion",
      render: v => v || <span style={{ color: "#aaa" }}>—</span>,
    },
    {
      title: "Códigos",
      render: (_, c) => (
        <span>
          <Badge count={c._count?.codigos || 0} showZero style={{ backgroundColor: "#6366f1" }} />{" "}
          <span style={{ fontSize: 12, color: "#64748b", marginLeft: 6 }}>
            {c._count?.codigos === 1 ? "código" : "códigos"}
          </span>
        </span>
      ),
    },
    {
      title: "Productos",
      render: (_, c) => (
        <Tag color={c._count?.productos > 0 ? "green" : "default"}>
          {c._count?.productos || 0} producto{c._count?.productos !== 1 ? "s" : ""}
        </Tag>
      ),
    },
    {
      title: "Estado",
      render: (_, c) => (
        <Switch
          checked={c.activo}
          size="small"
          onChange={v => actualizarConvenioAdmin(token, c.id, { activo: v }).then(cargar).catch(e => message.error(e.message))}
        />
      ),
    },
    {
      title: "Acciones",
      render: (_, c) => (
        <Space>
          <Tooltip title="Gestionar códigos">
            <Button
              icon={<KeyOutlined />}
              size="small"
              onClick={() => { setModalCodigo(c.id); formCodigo.resetFields(); }}
            />
          </Tooltip>
          <Button icon={<EditOutlined />} size="small" onClick={() => abrirEditar(c)} />
          <Popconfirm
            title="¿Eliminar este convenio?"
            description="Se eliminarán también sus códigos."
            onConfirm={() => eliminar(c.id)}
            okText="Sí, eliminar" cancelText="Cancelar" okButtonProps={{ danger: true }}
          >
            <Button icon={<DeleteOutlined />} size="small" danger />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  // ── Subcomponente: tabla de códigos del convenio en modal ──
  const convenioSeleccionado = convenios.find(c => c.id === modalCodigo);

  const columnasCodigos = [
    {
      title: "Código",
      dataIndex: "codigo",
      render: v => <code style={{ background: "#f1f5f9", padding: "2px 8px", borderRadius: 4 }}>{v}</code>,
    },
    {
      title: "Estado",
      render: (_, cod) => (
        <Switch
          checked={cod.activo}
          checkedChildren={<CheckCircleOutlined />}
          unCheckedChildren={<StopOutlined />}
          size="small"
          onChange={v => toggleCodigo(modalCodigo, cod.id, v)}
        />
      ),
    },
    {
      title: "",
      render: (_, cod) => (
        <Popconfirm
          title="¿Eliminar este código?"
          onConfirm={() => eliminarCodigo(modalCodigo, cod.id)}
          okText="Sí" cancelText="No" okButtonProps={{ danger: true }}
        >
          <Button icon={<DeleteOutlined />} size="small" danger />
        </Popconfirm>
      ),
    },
  ];

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold m-0">Convenios institucionales</h2>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={cargar} loading={cargando}>Recargar</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={abrirCrear}>Nuevo convenio</Button>
        </Space>
      </div>

      <Card>
        <Table
          dataSource={convenios}
          columns={columnas}
          rowKey="id"
          loading={cargando}
          pagination={false}
          locale={{ emptyText: "No hay convenios creados aún." }}
        />
      </Card>

      {/* Modal crear/editar convenio */}
      <Modal
        title={editando ? "Editar convenio" : "Nuevo convenio"}
        open={modalConvenio}
        onOk={guardarConvenio}
        onCancel={() => setModalConvenio(false)}
        confirmLoading={guardando}
        okText={editando ? "Guardar cambios" : "Crear convenio"}
        cancelText="Cancelar"
        destroyOnClose
      >
        <Form form={formConvenio} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            label="Nombre del convenio"
            name="nombre"
            rules={[{ required: true, message: "El nombre es obligatorio." }]}
          >
            <Input placeholder="Ej: Colegio SEK Chile" />
          </Form.Item>
          <Form.Item
            label="Tipo (clave única)"
            name="tipo"
            rules={[{ required: true, message: "El tipo es obligatorio." }]}
            extra="Se convierte a mayúsculas automáticamente. Ej: SEK, RIDS, EMPRESA1"
          >
            <Input placeholder="Ej: SEK" style={{ textTransform: "uppercase" }} />
          </Form.Item>
          <Form.Item label="Descripción" name="descripcion">
            <Input.TextArea rows={2} placeholder="Descripción opcional del convenio" />
          </Form.Item>
          {editando && (
            <Form.Item label="Activo" name="activo" valuePropName="checked">
              <Switch checkedChildren="Sí" unCheckedChildren="No" />
            </Form.Item>
          )}
        </Form>
      </Modal>

      {/* Modal gestión de códigos */}
      <Modal
        title={
          <span>
            <KeyOutlined style={{ marginRight: 8, color: "#6366f1" }} />
            Códigos — {convenioSeleccionado?.nombre}
            {" "}<Tag color="blue">{convenioSeleccionado?.tipo}</Tag>
          </span>
        }
        open={modalCodigo !== null}
        onCancel={() => setModalCodigo(null)}
        footer={null}
        width={560}
        destroyOnClose
      >
        {/* Agregar nuevo código */}
        <Form form={formCodigo} layout="inline" style={{ marginBottom: 16 }} onFinish={guardarCodigo}>
          <Form.Item
            name="codigo"
            rules={[{ required: true, message: "Escribe el código." }]}
            style={{ flex: 1 }}
          >
            <Input
              placeholder="Nuevo código de activación"
              style={{ textTransform: "uppercase" }}
            />
          </Form.Item>
          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              icon={<PlusOutlined />}
              loading={guardandoCodigo}
            >
              Agregar
            </Button>
          </Form.Item>
        </Form>

        <Table
          dataSource={convenioSeleccionado?.codigos || []}
          columns={columnasCodigos}
          rowKey="id"
          size="small"
          pagination={false}
          locale={{ emptyText: "Sin códigos. Agrega uno arriba." }}
        />
      </Modal>
    </>
  );
}
